import { NextResponse } from "next/server";
import { authErrorResponse, requireUser } from "@/lib/auth";
import { parseStockRows, type SheetProduct } from "@/lib/sheet-parser";

export const dynamic = "force-dynamic";

// Spreadsheet sumber stok & produk. Bisa diganti lewat .env (GOOGLE_SHEET_ID).
// Alamat hanya dibentuk dari ID ini ke docs.google.com, bukan dari input pengguna (aman dari SSRF).
const SHEET_ID = (process.env.GOOGLE_SHEET_ID || "1ewYoFC1TDbDk9aXbdLUaMV23-HBveG8F").replace(/[^A-Za-z0-9_-]/g, "");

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
      const rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[name], { header: 1, defval: "", raw: true });
      const list = parseStockRows(rows);
      if (list.length > best.length) { best = list; sheetName = name; }
    }
    if (!best.length) throw new Error("Tabel stok (kolom NAMA, SATUAN, STOK AWAL … STOK AKHIR) tidak ditemukan di spreadsheet.");
    return NextResponse.json({ ok: true, sheet: sheetName, count: best.length, products: best, fetchedAt: new Date().toISOString() });
  } catch (error) {
    const denied = authErrorResponse(error);
    if (denied) return denied;
    const message = error instanceof Error && error.name === "AbortError" ? "Google Sheet tidak merespons dalam 20 detik." : error instanceof Error ? error.message : "Gagal membaca Google Sheet.";
    return NextResponse.json({ ok: false, message }, { status: 502 });
  }
}
