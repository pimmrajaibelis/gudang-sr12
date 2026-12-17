import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, requireUser } from "@/lib/auth";
import { apiError, fail, firstIssue } from "@/lib/api-helpers";
import { productSchema, seedFromSnapshotIfEmpty, toProductDTO } from "@/lib/products";
import { movementData } from "@/lib/stock-movements";
import { actorOf, notifyStockChanges, safely } from "@/lib/inbox";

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
    const user = await requirePermission("product:write");
    const parsed = productSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    // Produk dan catatan stok awalnya disimpan bersamaan.
    const product = await prisma.$transaction(async (tx) => {
      const now = new Date();
      const created = await tx.product.create({ data: { ...parsed.data, updatedAt: now } });
      if (created.stock > 0) {
        await tx.stockMovement.create({ data: movementData({ productId: created.id, sku: created.sku, name: created.name, type: "INITIAL", before: 0, after: created.stock, reason: "Produk baru ditambahkan", user, at: now }) });
      }
      return created;
    });
    if (product.stock > 0) await notifyStockChanges([{ sku: product.sku, name: product.name, before: 0, after: product.stock, reason: "Produk baru ditambahkan" }], actorOf(user)).catch(safely("stok:produk-baru"));
    return NextResponse.json({ ok: true, product: toProductDTO(product) }, { status: 201 });
  } catch (error) {
    return apiError(error, "Gagal menyimpan produk.");
  }
}
