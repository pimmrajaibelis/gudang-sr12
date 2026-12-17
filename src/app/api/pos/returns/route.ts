import { NextResponse } from "next/server";
import { z } from "zod";
import type { Product } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { apiError, fail, firstIssue, HttpError } from "@/lib/api-helpers";
import { toProductDTO } from "@/lib/products";
import { movementData } from "@/lib/stock-movements";
import { actorOf, notifyStockChanges, safely } from "@/lib/inbox";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  clientRef: z.string().min(8).max(64),
  saleId: z.string().min(1).max(191),
  reason: z.string().trim().min(3, "Alasan retur wajib diisi.").max(255),
  refundMethod: z.enum(["Tunai", "Transfer", "QRIS"], { error: "Pilih cara pengembalian uang." }),
  items: z.array(z.object({
    saleItemId: z.string().min(1).max(191),
    quantity: z.number().int("Jumlah harus bilangan bulat.").min(1, "Jumlah retur minimal 1.").max(100_000),
    condition: z.enum(["LAYAK", "RUSAK"], { error: "Tentukan kondisi barang." }),
  })).min(1, "Pilih barang yang diretur.").max(100),
});

/**
 * Retur pelanggan. Wajib merujuk transaksi asal; jumlah tidak boleh melebihi yang dibeli (dikurangi retur sebelumnya).
 * Barang LAYAK kembali ke stok, barang RUSAK tidak. Diskon transaksi asal ikut dibagi rata ke nilai pengembalian.
 */
export async function POST(request: Request) {
  try {
    const user = await requirePermission("pos:void");
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { clientRef, saleId, reason, refundMethod, items } = parsed.data;

    const existing = await prisma.saleReturn.findUnique({ where: { clientRef }, include: { items: true } });
    if (existing) {
      if (existing.createdById !== user.id) return fail("Referensi retur tidak valid.", 409);
      return NextResponse.json({ ok: true, ret: existing, products: [] });
    }

    const now = new Date();
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now).replace(/-/g, "");
    const returnNo = `RTR-${day}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const byName = (user.name || user.email).slice(0, 120);

    const result = await prisma.$transaction(async (tx) => {
      // Kunci baris transaksi lebih dulu supaya retur & pembatalan tidak berjalan bersamaan.
      await tx.$queryRaw`SELECT id FROM Sale WHERE id = ${saleId} FOR UPDATE`;
      const sale = await tx.sale.findUnique({ where: { id: saleId }, include: { items: true, returns: { include: { items: true } } } });
      if (!sale) throw new HttpError(404, "Transaksi asal tidak ditemukan.");
      if (sale.voidedAt) throw new HttpError(409, "Transaksi ini sudah dibatalkan, tidak bisa diretur.");

      const doneQty = new Map<string, number>();
      let refunded = 0;
      for (const r of sale.returns) { refunded += r.refund; for (const i of r.items) if (i.saleItemId) doneQty.set(i.saleItemId, (doneQty.get(i.saleItemId) ?? 0) + i.quantity); }
      const askQty = new Map<string, number>();
      for (const i of items) askQty.set(i.saleItemId, (askQty.get(i.saleItemId) ?? 0) + i.quantity);

      const byId = new Map(sale.items.map((i) => [i.id, i]));
      for (const [id, q] of askQty) {
        const line = byId.get(id);
        if (!line) throw new HttpError(400, "Ada barang yang bukan bagian dari transaksi ini.");
        const left = line.quantity - (doneQty.get(id) ?? 0);
        if (q > left) throw new HttpError(409, `${line.name}: sisa yang bisa diretur hanya ${Math.max(0, left)}.`);
      }

      const goods = items.reduce((t, i) => t + byId.get(i.saleItemId)!.price * i.quantity, 0);
      const ratio = sale.subtotal > 0 ? sale.total / sale.subtotal : 1;
      const refund = Math.max(0, Math.min(Math.round(goods * ratio), sale.total - refunded));

      // Kembalikan stok hanya untuk barang layak jual. Urut per produk agar tidak deadlock.
      const back = new Map<string, number>();
      for (const i of items) { const pid = byId.get(i.saleItemId)!.productId; if (i.condition === "LAYAK" && pid) back.set(pid, (back.get(pid) ?? 0) + i.quantity); }
      const restocked = new Set<string>();
      const products: Product[] = [];
      const moved: { p: Product; q: number }[] = [];
      for (const [pid, q] of [...back].sort(([a], [b]) => a.localeCompare(b))) {
        const exists = await tx.product.findUnique({ where: { id: pid }, select: { id: true } });
        if (!exists) continue; // produknya sudah dihapus: catat retur saja
        const p = await tx.product.update({ where: { id: pid }, data: { stock: { increment: q }, updatedAt: now } });
        await tx.stockMovement.create({ data: movementData({ productId: p.id, sku: p.sku, name: p.name, type: "RETURN", before: p.stock - q, after: p.stock, reason: `Retur layak jual: ${reason}`, ref: returnNo, user, at: now }) });
        restocked.add(pid); products.push(p); moved.push({ p, q });
      }

      const ret = await tx.saleReturn.create({
        data: {
          returnNo, clientRef, saleId, reason, refund, refundMethod, createdById: user.id, createdByName: byName, createdAt: now,
          items: { create: items.map((i) => { const l = byId.get(i.saleItemId)!; return { saleItemId: l.id, productId: l.productId, sku: l.sku, name: l.name, quantity: i.quantity, price: l.price, condition: i.condition, restocked: i.condition === "LAYAK" && !!l.productId && restocked.has(l.productId) }; }) },
        },
        include: { items: true },
      });
      return { ret, products, moved };
    });

    const changes = result.moved.map(({ p, q }) => ({ sku: p.sku, name: p.name, before: p.stock - q, after: p.stock, reason: `Retur ${returnNo}` }));
    if (changes.length) await notifyStockChanges(changes, actorOf(user)).catch(safely("stok:retur"));
    return NextResponse.json({ ok: true, ret: result.ret, products: result.products.map(toProductDTO) }, { status: 201 });
  } catch (error) {
    return apiError(error, "Gagal menyimpan retur.");
  }
}
