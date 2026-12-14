"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Mascot from "./Mascot";
import { MOVEMENT_LABEL, MOVEMENT_TYPES, type MovementDTO } from "../lib/stock-movements";

/**
 * Riwayat Stok: catatan setiap perubahan stok fisik (siapa, kapan, berapa, dan kenapa).
 * Hanya baca. Datanya dicatat otomatis oleh server di setiap jalur yang mengubah stok.
 */
type Totals = { count: number; in: number; out: number };

const fmt = (v: number) => new Intl.NumberFormat("id-ID").format(v);
const whenFmt = new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function StockHistoryPanel({ sku, onSkuChange, canExport, onToast }: { sku: string; onSkuChange: (sku: string) => void; canExport: boolean; onToast: (m: string) => void }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [rows, setRows] = useState<MovementDTO[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [totals, setTotals] = useState<Totals>({ count: 0, in: 0, out: 0 });
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const seq = useRef(0);

  const params = useCallback(() => {
    const sp = new URLSearchParams();
    if (sku) sp.set("sku", sku);
    if (q.trim()) sp.set("q", q.trim());
    if (type) sp.set("type", type);
    if (from) sp.set("from", from);
    if (to) sp.set("to", to);
    return sp;
  }, [sku, q, type, from, to]);

  // Muat ulang dari awal setiap filter berubah (pencarian ditunda sebentar agar tidak menembak server tiap ketukan).
  useEffect(() => {
    const id = ++seq.current;
    setLoading(true); setFailed(false);
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/stock-movements?${params().toString()}`, { cache: "no-store" });
        const data = (await res.json()) as { ok: boolean; movements?: MovementDTO[]; nextCursor?: string | null; totals?: Totals; message?: string };
        if (id !== seq.current) return;
        if (!res.ok || !data.ok) throw new Error(data.message || "Gagal memuat riwayat stok.");
        setRows(data.movements ?? []); setNext(data.nextCursor ?? null); setTotals(data.totals ?? { count: 0, in: 0, out: 0 });
      } catch (error) {
        if (id !== seq.current) return;
        setFailed(true); onToast(error instanceof Error ? error.message : "Gagal memuat riwayat stok.");
      } finally { if (id === seq.current) setLoading(false); }
    }, q ? 300 : 0);
    return () => window.clearTimeout(t);
  }, [params, q, onToast]);

  async function loadMore() {
    if (!next || more) return;
    setMore(true);
    try {
      const sp = params(); sp.set("cursor", next);
      const res = await fetch(`/api/stock-movements?${sp.toString()}`, { cache: "no-store" });
      const data = (await res.json()) as { ok: boolean; movements?: MovementDTO[]; nextCursor?: string | null; message?: string };
      if (!res.ok || !data.ok) throw new Error(data.message || "Gagal memuat riwayat stok.");
      setRows((old) => [...old, ...(data.movements ?? [])]); setNext(data.nextCursor ?? null);
    } catch (error) { onToast(error instanceof Error ? error.message : "Gagal memuat riwayat stok."); }
    finally { setMore(false); }
  }

  const filtered = !!(sku || q.trim() || type || from || to);
  const reset = () => { onSkuChange(""); setQ(""); setType(""); setFrom(""); setTo(""); };
  const csvHref = `/api/stock-movements?${(() => { const sp = params(); sp.set("format", "csv"); return sp.toString(); })()}`;

  return <div className="sh-view">
    <div className="sh-stats">
      <article className="stat-card"><div className="stat-top"><span>Total catatan</span><span className="stat-icon blue">↺</span></div><div className="stat-value">{fmt(totals.count)}</div><div className="stat-foot">{filtered ? "Sesuai filter" : "Semua perubahan stok"}</div></article>
      <article className="stat-card"><div className="stat-top"><span>Stok bertambah</span><span className="stat-icon green">＋</span></div><div className="stat-value sh-up">+{fmt(totals.in)}</div><div className="stat-foot">Total unit masuk / naik</div></article>
      <article className="stat-card"><div className="stat-top"><span>Stok berkurang</span><span className="stat-icon amber">－</span></div><div className="stat-value sh-down">−{fmt(totals.out)}</div><div className="stat-foot">Total unit keluar / turun</div></article>
    </div>

    <div className="toolbar sh-toolbar">
      <div className="search-box"><span>⌕</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari produk, SKU, alasan, nomor invoice, nama petugas..." /></div>
      <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Jenis mutasi">
        <option value="">Semua jenis</option>
        {MOVEMENT_TYPES.map((t) => <option key={t} value={t}>{MOVEMENT_LABEL[t]}</option>)}
      </select>
      <label className="sh-date">Dari<input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
      <label className="sh-date">Sampai<input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
      {canExport && <a className="secondary-btn sh-export" href={csvHref} download title="Unduh riwayat sesuai filter (maks. 5.000 baris)">↓ Ekspor CSV</a>}
    </div>

    {(sku || filtered) && <div className="sh-chips">
      {sku && <span className="sh-chip">Produk: <strong>{sku}</strong><button onClick={() => onSkuChange("")} aria-label="Hapus filter produk">×</button></span>}
      <button className="sh-clear" onClick={reset}>Hapus semua filter</button>
    </div>}

    <section className="card full-table-card">
      {loading && rows.length === 0 ? <div className="sh-empty"><strong>Memuat riwayat…</strong></div>
        : failed && rows.length === 0 ? <div className="sh-empty"><strong>Riwayat belum bisa dimuat</strong><p>Periksa koneksi lalu coba lagi.</p><button className="secondary-btn" onClick={() => setQ((v) => v + "")}>Muat ulang</button></div>
        : rows.length === 0 ? <div className="sh-empty"><Mascot pose="empty" size={96} interactive={false} /><strong>{filtered ? "Tidak ada catatan yang cocok" : "Belum ada riwayat stok"}</strong><p>{filtered ? "Coba ubah kata kunci, jenis, atau rentang tanggal." : "Setiap perubahan stok (barang keluar, koreksi, impor, sinkron sheet) akan tercatat di sini."}</p></div>
        : <>
          <div className="table-scroll"><table className={loading ? "sh-loading" : undefined}>
            <thead><tr><th>WAKTU</th><th>PRODUK</th><th>JENIS</th><th>PERUBAHAN</th><th>STOK</th><th>OLEH</th><th>KETERANGAN</th></tr></thead>
            <tbody>{rows.map((m) => <tr key={m.id}>
              <td className="date-cell">{whenFmt.format(new Date(m.createdAt))}</td>
              <td><div className="sh-prod"><strong>{m.name}</strong><button className="sh-sku" onClick={() => onSkuChange(m.sku)} title="Lihat riwayat produk ini saja">{m.sku}</button></div></td>
              <td><span className={`sh-pill t-${m.type}`}>{MOVEMENT_LABEL[m.type]}</span></td>
              <td><span className={`sh-delta ${m.delta > 0 ? "up" : "down"}`}>{m.delta > 0 ? "+" : "−"}{fmt(Math.abs(m.delta))}</span></td>
              <td className="sh-bal">{fmt(m.before)} <i>→</i> <strong>{fmt(m.after)}</strong></td>
              <td>{m.userName}</td>
              <td className="sh-note">{m.reason || "-"}{m.ref && <span className="sh-ref">{m.ref}</span>}</td>
            </tr>)}</tbody>
          </table></div>
          <div className="sh-foot"><span>Menampilkan <strong>{fmt(rows.length)}</strong> dari <strong>{fmt(totals.count)}</strong> catatan</span>{next && <button className="secondary-btn" onClick={() => void loadMore()} disabled={more}>{more ? "Memuat…" : "Muat lebih banyak"}</button>}</div>
        </>}
    </section>
  </div>;
}
