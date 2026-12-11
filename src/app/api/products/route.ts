import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, requireUser } from "@/lib/auth";
import { apiError, fail, firstIssue } from "@/lib/api-helpers";
import { productSchema, seedFromSnapshotIfEmpty, toProductDTO } from "@/lib/products";

export const dynamic = "force-dynamic";

const ORDER = [{ position: "asc" as const }, { createdAt: "desc" as const }];

/** Daftar semua produk (semua role yang sudah login boleh melihat). */
export async function GET() {
  try {
    await requireUser();
    let rows = await prisma.product.findMany({ orderBy: ORDER });
    if (!rows.length) {
      await seedFromSnapshotIfEmpty();
      rows = await prisma.product.findMany({ orderBy: ORDER });
    }
    return NextResponse.json({ ok: true, products: rows.map(toProductDTO), serverTime: new Date().toISOString() });
  } catch (error) {
    return apiError(error, "Gagal memuat produk.");
  }
}

/** Tambah produk. */
export async function POST(request: Request) {
  try {
    await requirePermission("product:write");
    const parsed = productSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const product = await prisma.product.create({ data: { ...parsed.data, updatedAt: new Date() } });
    return NextResponse.json({ ok: true, product: toProductDTO(product) }, { status: 201 });
  } catch (error) {
    return apiError(error, "Gagal menyimpan produk.");
  }
}
