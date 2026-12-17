/**
 * Akses ke Google Sheet: baca (export xlsx) dan tulis balik (Apps Script Web App).
 * Dipakai oleh route /api/sheet-sync dan layanan sinkronisasi di sheet-sync.ts.
 */
import { parseStockRows, type SheetProduct } from "./sheet-parser";

export class SheetError extends Error {
  constructor(message: string, public status: number = 502) {
    super(message);
  }
}

// Spreadsheet sumber stok & produk. Bisa diganti lewat .env (GOOGLE_SHEET_ID).
// Alamat hanya dibentuk dari ID ini ke docs.google.com, bukan dari input pengguna (aman dari SSRF).
const SHEET_ID = () => (process.env.GOOGLE_SHEET_ID || "1ewYoFC1TDbDk9aXbdLUaMV23-HBveG8F").replace(/[^A-Za-z0-9_-]/g, "");

// Penulisan balik (web → sheet) lewat Google Apps Script Web App. Lihat apps-script/Code.gs.
// Alamat & rahasia hanya ada di server (.env), tidak pernah dikirim ke browser.
const SCRIPT_URL = () => (process.env.GOOGLE_SCRIPT_URL || "").trim();
export const sheetWritable = () => Boolean(SCRIPT_URL());

function safeScriptUrl(raw: string) {
  const u = new URL(raw);
  const okHost = u.hostname === "script.google.com" || u.hostname.endsWith(".googleusercontent.com");
  if (u.protocol !== "https:" || !okHost) throw new SheetError("GOOGLE_SCRIPT_URL harus berupa alamat https://script.google.com/macros/s/.../exec");
  return u;
}

async function download(url: string): Promise<Buffer> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url, { cache: "no-store", signal: controller.signal, redirect: "follow" });
    if (!res.ok) throw new SheetError(`Google Sheet membalas HTTP ${res.status}. Pastikan sheet dibagikan "Siapa saja yang memiliki link bisa melihat".`);
    const type = res.headers.get("content-type") || "";
    if (type.includes("text/html")) throw new SheetError('Google Sheet meminta login. Ubah akses menjadi "Siapa saja yang memiliki link bisa melihat".');
    return Buffer.from(await res.arrayBuffer());
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new SheetError("Google Sheet tidak merespons dalam 20 detik.");
    throw error;
  } finally { clearTimeout(timer); }
}

export type SheetData = { sheet: string; products: SheetProduct[]; writable: boolean; fetchedAt: string };

export async function fetchSheetProducts(): Promise<SheetData> {
  const XLSX = await import("xlsx");
  const buffer = await download(`https://docs.google.com/spreadsheets/d/${SHEET_ID()}/export?format=xlsx`);
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: false });
  let best: SheetProduct[] = [];
  let sheetName = "";
  for (const name of workbook.SheetNames) {
    const ws = workbook.Sheets[name];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "", raw: true });
    const start = ws["!ref"] ? XLSX.utils.decode_range(ws["!ref"]).s : { r: 0, c: 0 };
    const list = parseStockRows(rows, { row: start.r, col: start.c });
    if (list.length > best.length) { best = list; sheetName = name; }
  }
  if (!best.length) throw new SheetError("Tabel stok (kolom NAMA, SATUAN, STOK AWAL … STOK AKHIR) tidak ditemukan di spreadsheet.");
  return { sheet: sheetName, products: best, writable: sheetWritable(), fetchedAt: new Date().toISOString() };
}

export type PushUpdate = { sku: string; row: number; col: number; name: string; stock: number; expect?: number };
export type PushResult = { sku: string; ok: boolean; message?: string };

/** Web → Google Sheet: tulis stok ke sel STOK AKHIR lewat Apps Script. */
export async function pushToSheet(sheet: string, updates: PushUpdate[]): Promise<PushResult[]> {
  const raw = SCRIPT_URL();
  if (!raw) throw new SheetError("Penulisan ke Google Sheet belum diaktifkan (isi GOOGLE_SCRIPT_URL & GOOGLE_SCRIPT_SECRET di .env).", 503);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(safeScriptUrl(raw), {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" }, // text/plain agar Apps Script tidak butuh preflight
      body: JSON.stringify({ secret: process.env.GOOGLE_SCRIPT_SECRET || "", sheet, updates }),
      cache: "no-store",
      redirect: "follow",
      signal: controller.signal,
    });
    const text = await res.text();
    let data: { ok?: boolean; message?: string; results?: PushResult[] } | null = null;
    try { data = JSON.parse(text); } catch { /* bukan JSON */ }
    if (!data) throw new SheetError('Apps Script tidak membalas JSON. Pastikan Web App di-deploy dengan akses "Anyone" dan URL-nya berakhiran /exec.');
    if (!data.ok) throw new SheetError(data.message || "Apps Script menolak permintaan.");
    return data.results ?? [];
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new SheetError("Apps Script tidak merespons dalam 25 detik.");
    throw error;
  } finally { clearTimeout(timer); }
}
