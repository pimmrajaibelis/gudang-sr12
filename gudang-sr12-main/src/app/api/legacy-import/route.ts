import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { apiError, fail, firstIssue } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  invoices: z.array(z.object({
    invoiceNo: z.string().trim().min(1).max(40),
    sku: z.string().trim().max(100),
    name: z.string().trim().max(300),
    quantity: z.number().int().min(1).max(10_000_000),
    price: z.number().min(0).max(1e12),
    receiver: z.string().trim().max(120),
    createdAt: z.string().max(40),
  })).max(5000).optional(),
  products: z.array(z.object({
    sku: z.string().trim().min(1).max(100),
    price: z.number().min(0).max(1e12),
    location: z.string().trim().max(120),
    reserved: z.number().int().min(0).max(10_000_000),
  })).max(5000).optional(),
});

/**
 * Pemindahan satu kali data lama dari localStorage browser ke database.
 *  - invoice: ditambahkan bila nomor invoicenya belum ada (aman dijalankan berulang), stok TIDAK diubah.
 *  - produk: hanya mengisi yang masih kosong (harga 0, lokasi bawaan, stok dipesan 0); stok & nama tidak disentuh,
 *    supaya angka lama di browser tidak menimpa stok yang sudah benar dan ikut terkirim ke Google Sheet.
 */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { invoices = [], products = [] } = parsed.data;

    let invoicesCreated = 0, productsFilled = 0;

    if (invoices.length && can(user.role, "outgoing:create")) {
      const existing = new Set((await prisma.outgoingInvoice.findMany({ where: { invoiceNo: { in: invoices.map((i) => i.invoiceNo) } }, select: { invoiceNo: true } })).map((i) => i.invoiceNo));
      const fresh = invoices.filter((i) => !existing.has(i.invoiceNo));
      const ids = new Map((await prisma.product.findMany({ where: { sku: { in: [...new Set(fresh.map((i) => i.sku))] } }, select: { id: true, sku: true } })).map((p) => [p.sku.toLowerCase(), p.id]));
      if (fresh.length) {
        const res = await prisma.outgoingInvoice.createMany({
          skipDuplicates: true,
          data: fresh.map((i) => {
            const at = new Date(i.createdAt);
            return { invoiceNo: i.invoiceNo, productId: ids.get(i.sku.toLowerCase()) ?? null, sku: i.sku, name: i.name || i.sku, quantity: i.quantity, price: i.price, receiver: i.receiver || "-", createdByName: "Data lama (browser)", createdAt: Number.isNaN(at.getTime()) ? new Date() : at };
          }),
        });
        invoicesCreated = res.count;
      }
    }

    if (products.length && can(user.role, "product:write")) {
      const rows = await prisma.product.findMany({ where: { sku: { in: products.map((p) => p.sku) } } });
      const bySku = new Map(rows.map((p) => [p.sku.toLowerCase(), p]));
      const writes = [];
      for (const lp of products) {
        const p = bySku.get(lp.sku.toLowerCase());
        if (!p) continue;
        const data: { price?: number; location?: string; reserved?: number } = {};
        if (p.price === 0 && lp.price > 0) data.price = lp.price;
        if (p.location === "Gudang utama" && lp.location && lp.location !== "Gudang utama") data.location = lp.location;
        if (p.reserved === 0 && lp.reserved > 0) data.reserved = lp.reserved;
        if (Object.keys(data).length) { productsFilled++; writes.push(prisma.product.update({ where: { id: p.id }, data })); }
      }
      for (let i = 0; i < writes.length; i += 500) await prisma.$transaction(writes.slice(i, i + 500));
    }

    return NextResponse.json({ ok: true, invoicesCreated, productsFilled });
  } catch (error) {
    return apiError(error, "Gagal memindahkan data lama.");
  }
}
