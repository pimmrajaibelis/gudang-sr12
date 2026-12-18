import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { apiError, fail, firstIssue, HttpError } from "@/lib/api-helpers";
import { toProductDTO } from "@/lib/products";
import { movementData, type MovementType } from "@/lib/stock-movements";
import { actorOf, notifyStockChanges, safely } from "@/lib/inbox";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  productId: z.string({ error: "Pilih nama barang yang masuk." }).min(1, "Pilih nama barang yang masuk.").max(191),
  quantity: z.number({ error: "Jumlah stok minimal 1." }).int("Jumlah stok harus bilangan bulat.").min(1, "Jumlah stok minimal 1.").max(10_000_000, "Jumlah stok terlalu besar."),
  reason: z.enum(["NEW", "RETURN"], { error: "Pilih alasan: Barang masuk (baru) atau Return." }),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid.").optional(),
  location: z.string().trim().max(120, "Lokasi maksimal 120 karakter.").optional(),
  factory: z.string().trim().max(80, "Nama pabrik maksimal 80 karakter.").optional(),
  note: z.string().trim().max(80, "Catatan maksimal 80 karakter.").optional(),
});

/** Tanggal hari ini di WIB sebagai YYYY-MM-DD. */
const todayWib = (now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/**
 * Catat barang masuk untuk produk yang SUDAH ADA: tambah stok, (opsional) perbarui lokasi, dan tulis ke Riwayat Stok.
 * Penambahan stok memakai satu UPDATE atomik, jadi aman walau ada pengeluaran barang di saat yang sama.
 * Keterangan riwayat memuat alasan ("Barang masuk (baru)" atau "Return"), pabrik, dan catatan.
 */
export async function POST(request: Request) {
  try {
    const user = await requirePermission("incoming:create");
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { productId, quantity, reason, date, location, factory, note } = parsed.data;

    const now = new Date();
    const day = date ?? todayWib(now);
    if (day > todayWib(now)) return fail("Tanggal barang masuk tidak boleh di masa depan.");
    // Hari ini → pakai jam sekarang. Hari lampau → jam 12.00 WIB pada tanggal itu (urutan riwayat tetap wajar).
    const at = day === todayWib(now) ? now : new Date(`${day}T12:00:00+07:00`);

    const label = reason === "RETURN" ? "Return" : "Barang masuk (baru)";
    const type: MovementType = reason === "RETURN" ? "RETURN" : "IN";
    const reasonText = [label, factory ? `Pabrik: ${factory}` : "", location ? `Lokasi: ${location}` : "", note].filter(Boolean).join(" · ");

    const result = await prisma.$transaction(async (tx) => {
      const affected = location
        ? await tx.$executeRaw`UPDATE Product SET stock = stock + ${quantity}, location = ${location}, updatedAt = ${now} WHERE id = ${productId}`
        : await tx.$executeRaw`UPDATE Product SET stock = stock + ${quantity}, updatedAt = ${now} WHERE id = ${productId}`;
      if (affected === 0) throw new HttpError(404, "Produk tidak ditemukan. Muat ulang halaman.");
      const product = await tx.product.findUniqueOrThrow({ where: { id: productId } });
      // Stok sebelum = stok sekarang − jumlah masuk (penambahannya atomik di atas).
      await tx.stockMovement.create({ data: movementData({ productId, sku: product.sku, name: product.name, type, before: product.stock - quantity, after: product.stock, reason: reasonText, user, at }) });
      return product;
    });

    await notifyStockChanges([{ sku: result.sku, name: result.name, before: result.stock - quantity, after: result.stock, reason: reasonText }], actorOf(user)).catch(safely("stok:masuk"));
    return NextResponse.json({ ok: true, product: toProductDTO(result), message: `${label}: +${quantity} ${result.name}` }, { status: 201 });
  } catch (error) {
    return apiError(error, "Gagal mencatat barang masuk.");
  }
}
