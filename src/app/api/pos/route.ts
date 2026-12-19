import { NextResponse } from "next/server";
import { z } from "zod";
import type { Product } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission, requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { apiError, fail, firstIssue, HttpError } from "@/lib/api-helpers";
import { toProductDTO } from "@/lib/products";
import { movementData } from "@/lib/stock-movements";
import { actorOf, notifyStockChanges, safely } from "@/lib/inbox";
import { notifyLowStock } from "@/lib/notifications";

export const dynamic = "force-dynamic";

/** Riwayat transaksi (beserta retur). Kasir hanya melihat miliknya; ?finance=1 mengembalikan semua untuk halaman Keuangan. */
export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const finance = new URL(request.url).searchParams.has("finance");
    if (!can(user.role, finance ? "finance:view" : "pos:sell")) return fail("Role Anda tidak memiliki akses untuk tindakan ini.", 403);
    const sales = await prisma.sale.findMany({
      where: finance || can(user.role, "pos:void") ? {} : { cashierId: user.id },
      include: { items: true, returns: { include: { items: true }, orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "desc" },
      take: finance ? undefined : 200,
    });
    return NextResponse.json({ ok: true, sales });
  } catch (error) {
    return apiError(error, "Gagal memuat transaksi.");
  }
}

const bodySchema = z.object({
  clientRef: z.string().min(8).max(64),
  method: z.enum(["Tunai", "Transfer", "QRIS"], { error: "Pilih metode pembayaran." }),
  // Diskon dalam PERSEN (boleh desimal, mis. 2,5). Nilai rupiahnya selalu dihitung di server.
  discountPercent: z.number({ error: "Diskon harus berupa angka." }).min(0, "Diskon tidak boleh negatif.").max(100, "Diskon maksimal 100%.").default(0),
  paid: z.number().min(0),
  items: z.array(z.object({ productId: z.string().min(1).max(191), quantity: z.number().int().min(1, "Jumlah minimal 1.").max(100_000) })).min(1, "Keranjang masih kosong.").max(100),
});

/** Simpan penjualan dan kurangi stok dalam satu transaksi. Harga selalu diambil dari database. */
export async function POST(request: Request) {
  try {
    const user = await requirePermission("pos:sell");
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { clientRef, method, discountPercent, paid, items } = parsed.data;
    const percent = Math.round(discountPercent * 100) / 100; // maksimal 2 angka di belakang koma
    if (percent > 0 && !can(user.role, "pos:void")) return fail("Diskon hanya bisa diberikan Owner atau Admin.", 403);

    const existing = await prisma.sale.findUnique({ where: { clientRef }, include: { items: true } });
    if (existing) {
      if (existing.cashierId !== user.id) return fail("Referensi transaksi tidak valid.", 409);
      return NextResponse.json({ ok: true, sale: existing, products: [] });
    }

    // Gabungkan baris produk yang sama; urutkan agar dua kasir tidak saling mengunci (deadlock).
    const qty = new Map<string, number>();
    for (const i of items) qty.set(i.productId, (qty.get(i.productId) ?? 0) + i.quantity);
    const now = new Date();
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now).replace(/-/g, "");
    const receiptNo = `POS-${day}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const cashierName = (user.name || user.email).slice(0, 120);

    const result = await prisma.$transaction(async (tx) => {
      const lines: { productId: string; sku: string; name: string; quantity: number; price: number }[] = [];
      const products: Product[] = [];
      for (const [id, quantity] of [...qty].sort(([a], [b]) => a.localeCompare(b))) {
        const affected = await tx.$executeRaw`UPDATE Product SET stock = stock - ${quantity}, updatedAt = ${now} WHERE id = ${id} AND stock - reserved >= ${quantity}`;
        const p = await tx.product.findUnique({ where: { id } });
        if (!p) throw new HttpError(404, "Ada produk yang sudah tidak tersedia. Muat ulang halaman.");
        if (affected === 0) throw new HttpError(409, `Stok ${p.name} tersedia hanya ${Math.max(0, p.stock - p.reserved)}.`);
        if (p.price <= 0) throw new HttpError(409, `Harga ${p.name} belum diisi.`);
        lines.push({ productId: id, sku: p.sku, name: p.name, quantity, price: p.price });
        products.push(p);
      }
      const subtotal = lines.reduce((t, l) => t + l.price * l.quantity, 0);
      const discount = Math.min(subtotal, Math.round((subtotal * percent) / 100)); // dibulatkan ke rupiah
      const total = subtotal - discount;
      if (method === "Tunai" && paid < total) throw new HttpError(400, "Uang diterima masih kurang.");
      const sale = await tx.sale.create({
        data: { receiptNo, clientRef, method, subtotal, discount, total, paid: method === "Tunai" ? paid : total, cashierId: user.id, cashierName, createdAt: now, items: { create: lines } },
        include: { items: true },
      });
      await tx.stockMovement.createMany({
        data: lines.map((l, i) => movementData({ productId: l.productId, sku: l.sku, name: l.name, type: "SALE", before: products[i].stock + l.quantity, after: products[i].stock, reason: "Penjualan kasir", ref: receiptNo, user, at: now })),
      });
      return { sale, products };
    });

    const sold = result.products.map((p) => ({ sku: p.sku, name: p.name, before: p.stock + qty.get(p.id)!, after: p.stock, reason: `Kasir ${receiptNo}` }));
    await notifyStockChanges(sold, actorOf(user)).catch(safely("stok:kasir"));
    for (const p of result.products) void notifyLowStock(p.sku).catch(safely("stok:menipis"));

    return NextResponse.json({ ok: true, sale: result.sale, products: result.products.map(toProductDTO) }, { status: 201 });
  } catch (error) {
    return apiError(error, "Gagal menyimpan transaksi.");
  }
}
