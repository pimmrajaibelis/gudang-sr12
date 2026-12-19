import { z } from "zod";
import type { OutgoingInvoice, Product } from "@prisma/client";
import { prisma } from "./prisma";
import { SHEET_SNAPSHOT } from "./sheet-snapshot";
import { skuFromNo } from "./sheet-parser";
import { movementData } from "./stock-movements";

/** Bentuk produk yang dikirim ke browser (sama dengan tipe Product di page.tsx). */
export type ProductDTO = {
  id: string; sku: string; name: string; category: string;
  stock: number; reserved: number; price: number; location: string; updatedAt: string;
};

export const toProductDTO = (p: Product): ProductDTO => ({
  id: p.id, sku: p.sku, name: p.name, category: p.category,
  stock: p.stock, reserved: p.reserved, price: p.price, location: p.location,
  updatedAt: p.updatedAt.toISOString(),
});

export const toInvoiceDTO = (i: OutgoingInvoice) => ({
  id: i.id, invoiceNo: i.invoiceNo, productId: i.productId ?? "", sku: i.sku, name: i.name,
  quantity: i.quantity, price: i.price, receiver: i.receiver,
  createdBy: i.createdByName ?? "", createdAt: i.createdAt.toISOString(),
});

const num = (label: string, max: number) =>
  z.number({ error: `${label} harus berupa angka.` }).min(0, `${label} tidak boleh kurang dari 0.`).max(max, `${label} terlalu besar.`);
const int = (label: string, max = 10_000_000) =>
  num(label, max).refine((v) => Number.isInteger(v), `${label} harus bilangan bulat.`);

export const productSchema = z.object({
  sku: z.string({ error: "SKU dan nama produk wajib diisi." }).trim().min(1, "SKU dan nama produk wajib diisi.").max(100, "SKU maksimal 100 karakter."),
  name: z.string({ error: "SKU dan nama produk wajib diisi." }).trim().min(1, "SKU dan nama produk wajib diisi.").max(300, "Nama produk maksimal 300 karakter."),
  category: z.string().trim().max(120, "Kategori maksimal 120 karakter.").optional().transform((v) => v || "Umum"),
  stock: int("Stok fisik"),
  reserved: int("Stok dipesan").optional().transform((v) => v ?? 0),
  price: num("Harga", 1e12),
  location: z.string().trim().max(120, "Lokasi maksimal 120 karakter.").optional().transform((v) => v || "Gudang utama"),
});

/** Isi tabel Product dari snapshot bawaan bila masih kosong (sebelum sinkronisasi Google Sheet pertama). */
export async function seedFromSnapshotIfEmpty() {
  if ((await prisma.product.count()) > 0) return;
  const at = new Date("2026-11-30T00:00:00.000Z");
  await prisma.product.createMany({
    skipDuplicates: true,
    data: SHEET_SNAPSHOT.map(([no, category, name, unit, stock], i) => ({
      sku: skuFromNo(no, i), name: unit ? `${name} ${unit}` : name, category, stock,
      position: i + 1, updatedAt: at,
    })),
  });
  // Catat stok awalnya sebagai titik mulai riwayat.
  const made = await prisma.product.findMany({ where: { stock: { gt: 0 } }, select: { id: true, sku: true, name: true, stock: true } });
  if (made.length) {
    await prisma.stockMovement.createMany({ data: made.map((p) => movementData({ productId: p.id, sku: p.sku, name: p.name, type: "INITIAL", before: 0, after: p.stock, reason: "Data awal", actor: "Sistem", at })) });
  }
}
