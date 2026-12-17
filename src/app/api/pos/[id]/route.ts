import { NextResponse } from "next/server";
import { z } from "zod";
import type { Product } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { apiError, fail, firstIssue, HttpError } from "@/lib/api-helpers";
import { toProductDTO } from "@/lib/products";
import { movementData } from "@/lib/stock-movements";

const bodySchema = z.object({ reason: z.string().trim().min(3, "Alasan pembatalan wajib diisi.").max(255) });

/** Batalkan transaksi (wajib alasan): stok dikembalikan, riwayat tetap tersimpan. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePermission("pos:void");
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { id } = await params;
    const now = new Date();
    const result = await prisma.$transaction(async (tx) => {
      // Bersyarat, jadi dua klik bersamaan tidak mengembalikan stok dua kali.
      const { count } = await tx.sale.updateMany({ where: { id, voidedAt: null }, data: { voidedAt: now, voidedBy: (user.name || user.email).slice(0, 120), voidReason: parsed.data.reason } });
      if (!count) throw new HttpError(409, "Transaksi tidak ditemukan atau sudah dibatalkan.");
      // Baris transaksi sudah terkunci oleh updateMany di atas, jadi retur yang bersamaan sudah pasti terlihat di sini.
      if (await tx.saleReturn.count({ where: { saleId: id } })) throw new HttpError(409, "Transaksi ini sudah punya retur, tidak bisa dibatalkan.");
      const sale = await tx.sale.findUniqueOrThrow({ where: { id }, include: { items: true } });
      const products: Product[] = [];
      for (const item of [...sale.items].sort((a, b) => (a.productId ?? "").localeCompare(b.productId ?? ""))) {
        if (!item.productId) continue; // produknya sudah dihapus
        const p = await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity }, updatedAt: now } });
        await tx.stockMovement.create({ data: movementData({ productId: p.id, sku: p.sku, name: p.name, type: "VOID", before: p.stock - item.quantity, after: p.stock, reason: parsed.data.reason, ref: sale.receiptNo, user, at: now }) });
        products.push(p);
      }
      return { sale, products };
    });
    return NextResponse.json({ ok: true, sale: result.sale, products: result.products.map(toProductDTO) });
  } catch (error) {
    return apiError(error, "Gagal membatalkan transaksi.");
  }
}
