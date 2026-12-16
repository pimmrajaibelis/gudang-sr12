import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission, requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { apiError, fail, firstIssue, HttpError } from "@/lib/api-helpers";
import { toInvoiceDTO, toProductDTO } from "@/lib/products";
import { notifyLowStock } from "@/lib/notifications";
import { movementData } from "@/lib/stock-movements";
import { actorOf, notifyStockChanges, safely } from "@/lib/inbox";

export const dynamic = "force-dynamic";

/** Riwayat invoice pengeluaran (untuk halaman Keluarkan Barang dan Keuangan). */
export async function GET() {
  try {
    const user = await requireUser();
    if (!can(user.role, "outgoing:create") && !can(user.role, "finance:view")) return fail("Role Anda tidak memiliki akses untuk tindakan ini.", 403);
    const rows = await prisma.outgoingInvoice.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
    return NextResponse.json({ ok: true, invoices: rows.map(toInvoiceDTO) });
  } catch (error) {
    return apiError(error, "Gagal memuat invoice.");
  }
}

const bodySchema = z.object({
  productId: z.string({ error: "Pilih produk yang akan dikeluarkan." }).min(1, "Pilih produk yang akan dikeluarkan.").max(191),
  quantity: z.number({ error: "Jumlah barang minimal 1." }).int("Jumlah barang minimal 1.").min(1, "Jumlah barang minimal 1.").max(10_000_000),
  receiver: z.string({ error: "Nama penerima wajib diisi." }).trim().min(1, "Nama penerima wajib diisi.").max(120, "Nama penerima maksimal 120 karakter."),
});

function newInvoiceNo(now: Date) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(now).replace(/-/g, "");
  return `INV-${day}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

/**
 * Buat invoice pengeluaran dan kurangi stok dalam satu transaksi.
 * Pengurangan stok memakai satu UPDATE bersyarat (stok tersedia ≥ jumlah), jadi dua petugas yang
 * mengeluarkan barang yang sama di saat bersamaan tidak bisa membuat stok minus.
 */
export async function POST(request: Request) {
  try {
    const user = await requirePermission("outgoing:create");
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { productId, quantity, receiver } = parsed.data;

    let result: { invoice: Awaited<ReturnType<typeof prisma.outgoingInvoice.create>>; product: Awaited<ReturnType<typeof prisma.product.findUniqueOrThrow>> } | null = null;
    for (let attempt = 0; attempt < 3 && !result; attempt++) {
      try {
        result = await prisma.$transaction(async (tx) => {
          const now = new Date();
          const affected = await tx.$executeRaw`UPDATE Product SET stock = stock - ${quantity}, updatedAt = ${now} WHERE id = ${productId} AND stock - reserved >= ${quantity}`;
          if (affected === 0) {
            const p = await tx.product.findUnique({ where: { id: productId } });
            if (!p) throw new HttpError(404, "Produk tidak ditemukan. Muat ulang halaman.");
            throw new HttpError(409, `Stok tersedia hanya ${new Intl.NumberFormat("id-ID").format(Math.max(0, p.stock - p.reserved))} unit.`);
          }
          const product = await tx.product.findUniqueOrThrow({ where: { id: productId } });
          const invoice = await tx.outgoingInvoice.create({
            data: { invoiceNo: newInvoiceNo(now), productId, sku: product.sku, name: product.name, quantity, price: product.price, receiver, createdById: user.id, createdByName: user.name || user.email, createdAt: now },
          });
          // Stok sebelum = stok sekarang + jumlah keluar (pengurangannya atomik di atas).
          await tx.stockMovement.create({ data: movementData({ productId, sku: product.sku, name: product.name, type: "OUT", before: product.stock + quantity, after: product.stock, reason: `Keluar ke ${receiver}`, ref: invoice.invoiceNo, user, at: now }) });
          return { invoice, product };
        });
      } catch (error) {
        // Nomor invoice bentrok (sangat jarang) → ulangi dengan nomor baru.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002" && attempt < 2) continue;
        throw error;
      }
    }
    if (!result) return fail("Gagal membuat invoice. Coba lagi.", 500);

    // Peringatan stok hampir habis lewat push notification (tidak boleh menggagalkan transaksi).
    await notifyStockChanges([{ sku: result.product.sku, name: result.product.name, before: result.product.stock + quantity, after: result.product.stock, reason: `Keluar ke ${receiver}` }], actorOf(user)).catch(safely("stok:keluar"));
    void notifyLowStock(result.product.sku).catch((e) => console.error("notifyLowStock gagal:", e));

    return NextResponse.json({ ok: true, invoice: toInvoiceDTO(result.invoice), product: toProductDTO(result.product) }, { status: 201 });
  } catch (error) {
    return apiError(error, "Gagal membuat pengeluaran.");
  }
}
