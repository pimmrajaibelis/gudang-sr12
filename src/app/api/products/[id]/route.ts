import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { apiError, fail, firstIssue, HttpError } from "@/lib/api-helpers";
import { productSchema, toProductDTO } from "@/lib/products";
import { movementData } from "@/lib/stock-movements";

export const dynamic = "force-dynamic";

/** Ubah produk. Bila stok fisiknya berubah, selisihnya dicatat ke riwayat (alasan opsional lewat `stockReason`). */
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePermission("product:write");
    const { id } = await ctx.params;
    const raw = await request.json().catch(() => null);
    const parsed = productSchema.safeParse(raw);
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const stockReason = typeof (raw as { stockReason?: unknown } | null)?.stockReason === "string" ? (raw as { stockReason: string }).stockReason : "";
    const product = await prisma.$transaction(async (tx) => {
      // Kunci baris agar stok "sebelum" akurat walau ada pengeluaran barang di saat yang sama.
      const rows = await tx.$queryRaw<{ stock: number }[]>`SELECT stock FROM Product WHERE id = ${id} FOR UPDATE`;
      if (!rows.length) throw new HttpError(404, "Produk tidak ditemukan.");
      const before = Number(rows[0].stock);
      const now = new Date();
      const updated = await tx.product.update({ where: { id }, data: { ...parsed.data, updatedAt: now } });
      if (updated.stock !== before) {
        await tx.stockMovement.create({ data: movementData({ productId: id, sku: updated.sku, name: updated.name, type: "ADJUST", before, after: updated.stock, reason: stockReason || "Koreksi manual", user, at: now }) });
      }
      return updated;
    });
    return NextResponse.json({ ok: true, product: toProductDTO(product) });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return fail("Produk tidak ditemukan.", 404);
    return apiError(error, "Gagal menyimpan produk.");
  }
}

/** Hapus produk (hanya Owner). Invoice dan riwayat stok lama tetap tersimpan. */
export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePermission("product:delete");
    const { id } = await ctx.params;
    await prisma.$transaction(async (tx) => {
      const p = await tx.product.findUnique({ where: { id } });
      if (!p) throw new HttpError(404, "Produk tidak ditemukan.");
      // Sisa stok saat dihapus tetap tercatat; riwayatnya bertahan walau produknya hilang.
      if (p.stock > 0) await tx.stockMovement.create({ data: movementData({ productId: id, sku: p.sku, name: p.name, type: "DELETE", before: p.stock, after: 0, reason: "Produk dihapus", user }) });
      await tx.product.delete({ where: { id } });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return fail("Produk tidak ditemukan.", 404);
    return apiError(error, "Gagal menghapus produk.");
  }
}
