import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authErrorResponse, requireUser } from "@/lib/auth";
import { parseStockRows, type SheetProduct } from "@/lib/sheet-parser";

export const dynamic = "force-dynamic";

// Spreadsheet sumber stok & produk. Bisa diganti lewat .env (GOOGLE_SHEET_ID).
// Alamat hanya dibentuk dari ID ini ke docs.google.com, bukan dari input pengguna (aman dari SSRF).
const SHEET_ID = (process.env.GOOGLE_SHEET_ID || "1ewYoFC1TDbDk9aXbdLUaMV23-HBveG8F").replace(/[^A-Za-z0-9_-]/g, "");

// Penulisan balik (web → sheet) lewat Google Apps Script Web App. Lihat apps-script/Code.gs.
// Alamat & rahasia hanya ada di server (.env), tidak pernah dikirim ke browser.
const SCRIPT_URL = () => (process.env.GOOGLE_SCRIPT_URL || "").trim();
function safeScriptUrl(raw: string) {
  const u = new URL(raw);
  const okHost = u.hostname === "script.google.com" || u.hostname.endsWith(".googleusercontent.com");
  if (u.protocol !== "https:" || !okHost) throw new Error("GOOGLE_SCRIPT_URL harus berupa alamat https://script.google.com/macros/s/.../exec");
  return u;
}

const pushSchema = z.object({
  sheet: z.string().min(1).max(200),
  updates: z.array(z.object({
    sku: z.string().min(1).max(100),
    row: z.number().int().min(1).max(200000),
    col: z.number().int().min(1).max(2000),
    name: z.string().min(1).max(300),
    stock: z.number().int().min(0).max(10_000_000),
    expect: z.number().int().min(0).max(10_000_000).optional(),
  })).min(1).max(300),
});

async function download(url: string): Promise<Buffer> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url, { cache: "no-store", signal: controller.signal, redirect: "follow" });
    if (!res.ok) throw new Error(`Google Sheet membalas HTTP ${res.status}. Pastikan sheet dibagikan "Siapa saja yang memiliki link bisa melihat".`);
    const type = res.headers.get("content-type") || "";
    if (type.includes("text/html")) throw new Error('Google Sheet meminta login. Ubah akses menjadi "Siapa saja yang memiliki link bisa melihat".');
    return Buffer.from(await res.arrayBuffer());
  } finally { clearTimeout(timer); }
}

export async function GET() {
  try {
    await requireUser();
    const XLSX = await import("xlsx");
    const buffer = await download(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=xlsx`);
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
    if (!best.length) throw new Error("Tabel stok (kolom NAMA, SATUAN, STOK AWAL … STOK AKHIR) tidak ditemukan di spreadsheet.");
    return NextResponse.json({ ok: true, sheet: sheetName, count: best.length, products: best, writable: Boolean(SCRIPT_URL()), fetchedAt: new Date().toISOString() });
  } catch (error) {
    const denied = authErrorResponse(error);
    if (denied) return denied;
    const message = error instanceof Error && error.name === "AbortError" ? "Google Sheet tidak merespons dalam 20 detik." : error instanceof Error ? error.message : "Gagal membaca Google Sheet.";
    return NextResponse.json({ ok: false, message }, { status: 502 });
  }
}

/** Web → Google Sheet: tulis stok yang diubah di web ke sel STOK AKHIR di spreadsheet. */
export async function POST(request: NextRequest) {
  try {
    await requireUser();
    const raw = SCRIPT_URL();
    if (!raw) return NextResponse.json({ ok: false, message: "Penulisan ke Google Sheet belum diaktifkan (isi GOOGLE_SCRIPT_URL & GOOGLE_SCRIPT_SECRET di .env)." }, { status: 503 });
    const parsed = pushSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ ok: false, message: "Format data stok tidak valid." }, { status: 400 });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const res = await fetch(safeScriptUrl(raw), {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, // text/plain agar Apps Script tidak butuh preflight
        body: JSON.stringify({ secret: process.env.GOOGLE_SCRIPT_SECRET || "", ...parsed.data }),
        cache: "no-store",
        redirect: "follow",
        signal: controller.signal,
      });
      const text = await res.text();
      let data: { ok?: boolean; message?: string; results?: { sku: string; ok: boolean; message?: string }[] } | null = null;
      try { data = JSON.parse(text); } catch { /* bukan JSON */ }
      if (!data) return NextResponse.json({ ok: false, message: "Apps Script tidak membalas JSON. Pastikan Web App di-deploy dengan akses \"Anyone\" dan URL-nya berakhiran /exec." }, { status: 502 });
      if (!data.ok) return NextResponse.json({ ok: false, message: data.message || "Apps Script menolak permintaan." }, { status: 502 });
      return NextResponse.json({ ok: true, results: data.results ?? [] });
    } finally { clearTimeout(timer); }
  } catch (error) {
    const denied = authErrorResponse(error);
    if (denied) return denied;
    const message = error instanceof Error && error.name === "AbortError" ? "Apps Script tidak merespons dalam 25 detik." : error instanceof Error ? error.message : "Gagal menulis ke Google Sheet.";
    return NextResponse.json({ ok: false, message }, { status: 502 });
  }
}
