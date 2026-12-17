/**
 * Sinkronisasi dua arah Google Sheet ↔ database (dijalankan di server).
 *
 * Aturan sama dengan versi lama yang berjalan di browser, tetapi "stok terakhir yang diketahui di sheet"
 * (baseline) sekarang disimpan per produk di database (Product.sheetStock / sheetPrice), bukan di localStorage,
 * sehingga semua pengguna dan perangkat berbagi keadaan yang sama.
 *
 *  1. Web → Sheet: produk yang stoknya beda dari baseline ditulis ke sel STOK AKHIR (dengan `expect` = baseline).
 *  2. Sheet → Web: stok dari sheet hanya menimpa stok web bila nilai di sheet BERUBAH dari baseline
 *     (atau bila force). Edit stok di web yang belum terkirim tidak tertimpa.
 */
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { fetchSheetProducts, pushToSheet, type PushUpdate, type SheetData } from "./sheet-source";
import { movementData } from "./stock-movements";
import { notifyStockChanges, safely } from "./inbox";

export type SyncMode = "full" | "push";
export type SyncSummary = {
  mode: SyncMode; sheet: string; fetchedAt: string; writable: boolean;
  total: number; added: number; changed: number; removed: number; skippedRemovals: number;
  pushed: number; pushFailed: string[];
};

const MAPPING_TTL = 10 * 60_000; // posisi sel dipakai ulang saat mode "push" (baris diverifikasi Apps Script lewat nama & expect)
const CHUNK = 300; // batas jumlah update per permintaan tulis

let running: Promise<SyncSummary> | null = null; // satu sinkronisasi pada satu waktu (per proses server)
let cache: { at: number; data: SheetData } | null = null;
const pushFail = new Map<string, number>(); // sku → stok yang ditolak sheet (jangan diulang terus)

export function runSheetSync(opts: { mode?: SyncMode; force?: boolean } = {}) {
  if (!running) running = doSync(opts).finally(() => { running = null; });
  return running;
}

async function doSync({ mode = "full", force = false }: { mode?: SyncMode; force?: boolean }): Promise<SyncSummary> {
  const fresh = mode === "push" && cache && Date.now() - cache.at < MAPPING_TTL ? cache.data : null;
  const src = fresh ?? (await fetchSheetProducts());
  if (!fresh) cache = { at: Date.now(), data: src };
  const bySku = new Map(src.products.map((x) => [x.sku, x]));

  // ── 1. Web → Sheet ─────────────────────────────────────────────
  let pushed = 0;
  const pushFailed: string[] = [];
  const pushedStock = new Map<string, number>();
  if (src.writable && !force) {
    const rows = await prisma.product.findMany({ where: { sheetStock: { not: null } }, select: { sku: true, stock: true, sheetStock: true } });
    const updates: PushUpdate[] = [];
    for (const p of rows) {
      const m = bySku.get(p.sku);
      if (!m || m.row === undefined || m.col === undefined || p.sheetStock === null || p.sheetStock === p.stock) continue;
      if (pushFail.get(p.sku) === p.stock) continue;
      updates.push({ sku: p.sku, row: m.row, col: m.col, name: m.rawName || m.name, stock: p.stock, expect: p.sheetStock });
    }
    for (let i = 0; i < updates.length; i += CHUNK) {
      const chunk = updates.slice(i, i + CHUNK);
      let results;
      try { results = await pushToSheet(src.sheet, chunk); }
      catch (error) { pushFailed.push(error instanceof Error ? error.message : "Gagal menulis ke Google Sheet."); break; }
      const byStock = new Map(chunk.map((u) => [u.sku, u.stock]));
      const writes: Prisma.PrismaPromise<unknown>[] = [];
      for (const r of results) {
        const v = byStock.get(r.sku);
        if (v === undefined) continue;
        if (r.ok) { pushed++; pushFail.delete(r.sku); pushedStock.set(r.sku, v); writes.push(prisma.product.updateMany({ where: { sku: r.sku }, data: { sheetStock: v } })); }
        else { pushFail.set(r.sku, v); if (r.message) pushFailed.push(r.message); }
      }
      if (writes.length) await prisma.$transaction(writes);
    }
  }

  const base = { mode, sheet: src.sheet, fetchedAt: src.fetchedAt, writable: src.writable, total: src.products.length, pushed, pushFailed };
  if (mode === "push") return { ...base, added: 0, changed: 0, removed: 0, skippedRemovals: 0 };

  // ── 2. Sheet → Web ─────────────────────────────────────────────
  const existing = await prisma.product.findMany();
  const prev = new Map(existing.map((p) => [p.sku.toLowerCase(), p]));
  const now = new Date();
  const creates: Prisma.ProductCreateManyInput[] = [];
  const writes: Prisma.PrismaPromise<unknown>[] = [];
  const moves: Prisma.StockMovementCreateManyInput[] = []; // riwayat stok yang berubah gara-gara sheet
  const SHEET = { type: "SHEET" as const, actor: "Google Sheet", at: now };
  let added = 0, changed = 0;

  src.products.forEach((x, i) => {
    const incoming = pushedStock.get(x.sku) ?? x.stock; // stok yang baru kita tulis = nilai sheet sekarang
    const position = i + 1;
    const o = prev.get(x.sku.toLowerCase());
    if (!o) {
      added++;
      creates.push({ sku: x.sku, name: x.name, category: x.category, stock: incoming, price: x.price ?? 0, position, sheetStock: incoming, sheetPrice: x.price ?? null, updatedAt: now });
      return;
    }
    const sheetChanged = force || o.sheetStock === null || o.sheetStock !== incoming;
    const stock = sheetChanged ? incoming : o.stock;
    if (stock !== o.stock) { changed++; moves.push(movementData({ ...SHEET, productId: o.id, sku: o.sku, name: x.name, before: o.stock, after: stock, reason: "Stok diubah di Google Sheet" })); }
    // Harga: dari sheet bila ada kolom HARGA & nilainya berubah di sheet (atau harga di web masih 0); edit harga di web tidak ditimpa terus-menerus.
    const priceChanged = x.price !== undefined && x.price > 0 && (o.price === 0 || o.sheetPrice === null || o.sheetPrice !== x.price);
    const price = priceChanged ? (x.price as number) : o.price;
    const data: Prisma.ProductUpdateInput = {};
    if (o.name !== x.name) data.name = x.name;
    if (o.category !== x.category) data.category = x.category;
    if (stock !== o.stock) data.stock = stock;
    if (price !== o.price) data.price = price;
    if (o.sheetStock !== incoming) data.sheetStock = incoming;
    if (o.sheetPrice !== (x.price ?? null)) data.sheetPrice = x.price ?? null;
    if (o.position !== position) data.position = position;
    if (stock !== o.stock || price !== o.price) data.updatedAt = now;
    if (Object.keys(data).length) writes.push(prisma.product.update({ where: { id: o.id }, data }));
  });
  const createdKeys = creates.filter((c) => (c.stock ?? 0) > 0);

  // Produk yang berasal dari sheet tapi barisnya sudah hilang → dihapus (produk buatan web tidak disentuh).
  // Pengaman: bila sheet tiba-tiba terbaca jauh lebih sedikit, penghapusan ditunda.
  const incomingKeys = new Set(src.products.map((x) => x.sku.toLowerCase()));
  const fromSheet = existing.filter((p) => p.sheetStock !== null);
  const gone = fromSheet.filter((p) => !incomingKeys.has(p.sku.toLowerCase()));
  let removed = 0, skippedRemovals = 0;
  if (gone.length) {
    if (src.products.length >= fromSheet.length * 0.5) {
      removed = gone.length;
      for (const g of gone) if (g.stock > 0) moves.push(movementData({ ...SHEET, type: "DELETE", productId: g.id, sku: g.sku, name: g.name, before: g.stock, after: 0, reason: "Baris dihapus dari Google Sheet" }));
      writes.push(prisma.product.deleteMany({ where: { id: { in: gone.map((p) => p.id) } } }));
    }
    else skippedRemovals = gone.length;
  }

  const ops: Prisma.PrismaPromise<unknown>[] = [];
  if (creates.length) ops.push(prisma.product.createMany({ data: creates, skipDuplicates: true }));
  if (moves.length) ops.push(prisma.stockMovement.createMany({ data: moves })); // sebelum penghapusan, supaya tertaut ke produknya
  ops.push(...writes);
  if (ops.length) await prisma.$transaction(ops);
  // Produk baru dari sheet: catat stok awalnya (id baru diketahui setelah dibuat).
  if (createdKeys.length) {
    const made = await prisma.product.findMany({ where: { sku: { in: createdKeys.map((c) => c.sku) } }, select: { id: true, sku: true } });
    const idBySku = new Map(made.map((m) => [m.sku, m.id]));
    await prisma.stockMovement.createMany({ data: createdKeys.map((c) => movementData({ ...SHEET, type: "INITIAL", productId: idBySku.get(c.sku) ?? null, sku: c.sku, name: c.name, before: 0, after: c.stock ?? 0, reason: "Produk baru dari Google Sheet" })) });
  }
  // Kabari pengguna bila stok berubah gara-gara sheet (satu ringkasan, bukan satu per produk).
  const sheetChanges = moves.filter((m) => m.after !== m.before).map((m) => ({ sku: m.sku, name: m.name, before: m.before, after: m.after, reason: "Google Sheet" }));
  if (createdKeys.length) sheetChanges.push(...createdKeys.filter((c) => (c.stock ?? 0) > 0).map((c) => ({ sku: c.sku, name: c.name, before: 0, after: c.stock ?? 0, reason: "Google Sheet" })));
  await notifyStockChanges(sheetChanges, { id: null, name: "Google Sheet" }).catch(safely("stok:sheet"));
  cache = { at: Date.now(), data: src };
  return { ...base, added, changed, removed, skippedRemovals };
}
