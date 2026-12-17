import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { apiError, fail, firstIssue } from "@/lib/api-helpers";
import { productSchema } from "@/lib/products";
import { movementFields } from "@/lib/stock-movements";
import { actorOf, notifyStockChanges, safely, type StockChange } from "@/lib/inbox";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ products: z.array(productSchema).min(1, "Tidak ada produk untuk diimpor.").max(3000, "Maksimal 3000 produk per impor.") });

/** Impor massal (Excel / CSV / API): SKU yang sudah ada diperbarui, SKU baru ditambahkan. */
export async function POST(request: Request) {
  try {
    const user = await requirePermission("data:import");
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));

    // Gabungkan SKU kembar di dalam file (yang terakhir menang); pencocokan SKU tidak membedakan huruf besar/kecil.
    const list = new Map(parsed.data.products.map((p) => [p.sku.toLowerCase(), p]));
    const found = await prisma.product.findMany({ where: { sku: { in: [...list.values()].map((p) => p.sku) } }, select: { id: true, sku: true, stock: true } });
    const oldBySku = new Map(found.map((p) => [p.sku.toLowerCase(), p]));
    const now = new Date();
    let created = 0, updated = 0;
    const changes: StockChange[] = [];
    const ops = [...list.entries()].map(([key, p]) => {
      const old = oldBySku.get(key);
      const before = old?.stock ?? 0;
      // Perubahan stok dari impor ikut dicatat (produk baru: dari 0 ke stok awalnya).
      const movements = p.stock !== before
        ? { movements: { create: movementFields({ sku: p.sku, name: p.name, type: "IMPORT", before, after: p.stock, reason: old ? "Impor Excel/CSV" : "Produk baru dari impor", user, at: now }) } }
        : {};
      if (p.stock !== before) changes.push({ sku: p.sku, name: p.name, before, after: p.stock });
      if (old) { updated++; return prisma.product.update({ where: { id: old.id }, data: { ...p, updatedAt: now, ...movements } }); }
      created++;
      return prisma.product.create({ data: { ...p, updatedAt: now, ...movements } });
    });
    for (let i = 0; i < ops.length; i += 500) await prisma.$transaction(ops.slice(i, i + 500));
    await notifyStockChanges(changes.map((c) => ({ ...c, reason: "Impor Excel/CSV" })), actorOf(user)).catch(safely("stok:impor"));
    return NextResponse.json({ ok: true, count: list.size, created, updated });
  } catch (error) {
    return apiError(error, "Gagal mengimpor produk.");
  }
}
