import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { apiError, fail, firstIssue } from "@/lib/api-helpers";
import { productSchema, toProductDTO } from "@/lib/products";

export const dynamic = "force-dynamic";

/** Ubah produk. */
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requirePermission("product:write");
    const { id } = await ctx.params;
    const parsed = productSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const product = await prisma.product.update({ where: { id }, data: { ...parsed.data, updatedAt: new Date() } });
    return NextResponse.json({ ok: true, product: toProductDTO(product) });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return fail("Produk tidak ditemukan.", 404);
    return apiError(error, "Gagal menyimpan produk.");
  }
}

/** Hapus produk (hanya Owner). Invoice lama tetap tersimpan. */
export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requirePermission("product:delete");
    const { id } = await ctx.params;
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return fail("Produk tidak ditemukan.", 404);
    return apiError(error, "Gagal menghapus produk.");
  }
}
