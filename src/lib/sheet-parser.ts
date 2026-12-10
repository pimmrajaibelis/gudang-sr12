/**
 * Parser tabel stok "DAILY REPORT" (Google Sheet CV Khalifa Indonesia).
 * Murni fungsi (tanpa import Node/Prisma) sehingga aman dipakai di server maupun diuji terpisah.
 *
 * Kolom dikenali dari teks header, bukan dari posisi huruf kolom, jadi tetap jalan
 * kalau kolom disembunyikan / digeser: NO, NAMA, SATUAN, STOK AWAL ... STOK AKHIR, TANGGAL.
 */
export type SheetProduct = {
  sku: string; name: string; category: string; unit: string; stock: number;
  /** Posisi sel stok di spreadsheet (1-based) — dipakai untuk menulis balik web → sheet. */
  row?: number; col?: number;
  /** Isi kolom NAMA apa adanya (tanpa satuan) — dipakai untuk verifikasi baris sebelum menulis. */
  rawName?: string;
  /** Harga satuan dari kolom HARGA (HARGA JUAL diutamakan). Tidak ada = kolom harga tidak ditemukan. */
  price?: number;
};

const norm = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();
const up = (v: unknown) => norm(v).toUpperCase();
const num = (v: unknown): number => {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const raw = norm(v).replace(/,/g, "");
  if (!raw || raw === "-") return 0;
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
};
const title = (s: string) => s.toLowerCase().replace(/(^|[\s&/(-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());

export function skuFromNo(no: string, row: number) {
  return no ? `SR12-${no.padStart(3, "0")}` : `SR12-R${row}`;
}

/** origin = posisi sel kiri-atas data pada sheet asli (0-based), karena sheet_to_json bisa mulai bukan dari A1. */
export function parseStockRows(rows: unknown[][], origin: { row: number; col: number } = { row: 0, col: 0 }): SheetProduct[] {
  let h = -1;
  for (let i = 0; i < Math.min(rows.length, 40); i++) {
    const cells = (rows[i] ?? []).map(up);
    if (cells.includes("NAMA") && cells.includes("SATUAN") && cells.some((c) => c.startsWith("STOK AWAL"))) { h = i; break; }
  }
  if (h < 0) return [];
  const head = rows[h].map(up);
  const iNo = head.indexOf("NO");
  const iName = head.indexOf("NAMA");
  const iUnit = head.indexOf("SATUAN");
  let iEnd = head.findIndex((c) => c === "STOK" || c === "STOK AKHIR");
  if (iEnd < 0) { const t = head.indexOf("TANGGAL"); iEnd = t > 0 ? t - 1 : -1; }
  if (iName < 0 || iEnd < 0) return [];
  // Kolom harga: utamakan "HARGA JUAL", kalau tidak ada pakai kolom pertama yang diawali HARGA / PRICE.
  let iPrice = head.findIndex((c) => /^(HARGA|PRICE)\b.*\bJUAL\b/.test(c) || c === "HARGA JUAL");
  if (iPrice < 0) iPrice = head.findIndex((c) => /^(HARGA|PRICE)\b/.test(c));

  const out: SheetProduct[] = [];
  const seen = new Map<string, number>();
  let category = "Umum";
  for (let r = h + 1; r < rows.length; r++) {
    const row = rows[r] ?? [];
    const name = norm(row[iName]);
    if (!name) continue;
    const upName = name.toUpperCase();
    if (upName === "PRODUK" || /^(GRAND )?TOTAL\b/.test(upName)) continue;
    const no = iNo >= 0 ? norm(row[iNo]) : "";
    const unit = iUnit >= 0 ? norm(row[iUnit]) : "";
    if (!no && !unit) { category = title(name); continue; } // baris judul kategori (PRODUK HERBAL, PERSONAL CARE, ...)
    let sku = skuFromNo(no, r + 1);
    const n = (seen.get(sku) ?? 0) + 1;
    seen.set(sku, n);
    if (n > 1) sku = `${sku}-${n}`;
    out.push({
      sku, name: unit ? `${name} ${unit}` : name, category, unit, stock: Math.max(0, Math.round(num(row[iEnd]))),
      row: origin.row + r + 1, col: origin.col + iEnd + 1, rawName: name,
      ...(iPrice >= 0 ? { price: Math.max(0, Math.round(num(row[iPrice]))) } : {}),
    });
  }
  return out;
}
