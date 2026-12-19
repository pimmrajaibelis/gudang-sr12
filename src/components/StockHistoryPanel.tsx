"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Portal from "./Portal";
import Mascot from "./Mascot";
import { MOVEMENT_LABEL, MOVEMENT_TYPES, type MovementDTO } from "../lib/stock-movements";

/**
 * Riwayat Stok: catatan setiap perubahan stok fisik (siapa, kapan, berapa, dan kenapa).
 * Hanya baca. Datanya dicatat otomatis oleh server di setiap jalur yang mengubah stok.
 */
type Totals = { count: number; in: number; out: number };

/** Jumlah catatan terbaru yang tampil secara bawaan; sisanya lewat tombol "Lihat semua". */
const PREVIEW = 20;

const fmt = (v: number) => new Intl.NumberFormat("id-ID").format(v);
const whenFmt = new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const whenLong = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });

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
  const [showAll, setShowAll] = useState(false);
  const [failed, setFailed] = useState(false);
  const seq = useRef(0);
  const [detail, setDetail] = useState<MovementDTO | null>(null);
  const [sugOpen, setSugOpen] = useState(false);
  const [loadedQ, setLoadedQ] = useState("");
  const dismissed = useRef("");
  const closeDetail = () => { if (detail) dismissed.current = detail.id; setDetail(null); };

  const params = useCallback(() => {
    const sp = new URLSearchParams();
    sp.set("limit", String(PREVIEW));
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
    const qNow = q.trim();
    setLoading(true); setFailed(false); setShowAll(false);
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/stock-movements?${params().toString()}`, { cache: "no-store" });
        const data = (await res.json()) as { ok: boolean; movements?: MovementDTO[]; nextCursor?: string | null; totals?: Totals; message?: string };
        if (id !== seq.current) return;
        if (!res.ok || !data.ok) throw new Error(data.message || "Gagal memuat riwayat stok.");
        setRows(data.movements ?? []); setNext(data.nextCursor ?? null); setTotals(data.totals ?? { count: 0, in: 0, out: 0 }); setLoadedQ(qNow);
      } catch (error) {
        if (id !== seq.current) return;
        setFailed(true); onToast(error instanceof Error ? error.message : "Gagal memuat riwayat stok.");
      } finally { if (id === seq.current) setLoading(false); }
    }, q ? 300 : 0);
    return () => window.clearTimeout(t);
  }, [params, q, onToast]);

  // "Lihat semua": ambil sisa catatan per 200 baris (maks. 5.000), lalu tampilkan seluruhnya.
  async function loadAll() {
    if (more) return;
    if (!next) { setShowAll(true); return; }
    const id = seq.current;
    setMore(true);
    try {
      let cursor: string | null = next; let acc = rows;
      while (cursor && acc.length < 5000) {
        const sp = params(); sp.set("cursor", cursor); sp.set("limit", "200");
        const res = await fetch(`/api/stock-movements?${sp.toString()}`, { cache: "no-store" });
        const data = (await res.json()) as { ok: boolean; movements?: MovementDTO[]; nextCursor?: string | null; message?: string };
        if (id !== seq.current) return;
        if (!res.ok || !data.ok) throw new Error(data.message || "Gagal memuat riwayat stok.");
        acc = [...acc, ...(data.movements ?? [])]; cursor = data.nextCursor ?? null;
      }
      setRows(acc); setNext(cursor); setShowAll(true);
    } catch (error) { onToast(error instanceof Error ? error.message : "Gagal memuat riwayat stok."); }
    finally { setMore(false); }
  }
  const collapse = () => { setShowAll(false); window.scrollTo({ top: 0, behavior: "smooth" }); };

  // Pencarian hanya menemukan 1 catatan → langsung tampilkan detailnya (sekali per catatan; tutup = tidak muncul lagi sampai kata kunci berubah).
  useEffect(() => {
    const t = q.trim();
    if (!t || loading || failed || loadedQ !== t || next || rows.length !== 1) return;
    if (dismissed.current === rows[0].id) return;
    setDetail(rows[0]); setSugOpen(false);
  }, [rows, loading, failed, loadedQ, q, next]);
  useEffect(() => {
    if (!detail) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeDetail(); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail]);
  const openDetail = (m: MovementDTO) => { setDetail(m); setSugOpen(false); };

  const visibleRows = showAll ? rows : rows.slice(0, PREVIEW);
  const hasMore = !!next || rows.length > PREVIEW;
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
      <div className="search-box sh-search"><span>⌕</span><input value={q} onChange={(e) => { dismissed.current = ""; setQ(e.target.value); setSugOpen(true); }} onFocus={() => setSugOpen(true)} onBlur={() => window.setTimeout(() => setSugOpen(false), 150)} onKeyDown={(e) => { if (e.key === "Escape") setSugOpen(false); }} autoComplete="off" placeholder="Cari produk, SKU, alasan, nomor invoice, nama petugas..." />
        {sugOpen && q.trim() && !loading && loadedQ === q.trim() && rows.length > 0 && <div className="sh-sug" role="listbox">{rows.slice(0, 6).map((m) => <button type="button" key={m.id} className="sh-sug-item" onMouseDown={(e) => e.preventDefault()} onClick={() => openDetail(m)}><span className="sh-sug-main"><strong>{m.name}</strong><small>{m.sku} · {whenFmt.format(new Date(m.createdAt))}</small></span><span className={`sh-pill t-${m.type}`}>{MOVEMENT_LABEL[m.type]}</span><span className={`sh-delta ${m.delta > 0 ? "up" : "down"}`}>{m.delta > 0 ? "+" : "−"}{fmt(Math.abs(m.delta))}</span></button>)}{rows.length > 6 && <div className="sh-sug-more">+ catatan lain di tabel di bawah</div>}</div>}
      </div>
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
            <thead><tr><th>WAKTU</th><th>PRODUK</th><th>JENIS</th><th>PERUBAHAN</th><th>STOK</th><th>OLEH</th><th>KETERANGAN</th><th className="sh-act-h"></th></tr></thead>
            <tbody>{visibleRows.map((m) => <tr key={m.id}>
              <td className="date-cell">{whenFmt.format(new Date(m.createdAt))}</td>
              <td><div className="sh-prod"><strong>{m.name}</strong><button className="sh-sku" onClick={() => onSkuChange(m.sku)} title="Lihat riwayat produk ini saja">{m.sku}</button></div></td>
              <td><span className={`sh-pill t-${m.type}`}>{MOVEMENT_LABEL[m.type]}</span></td>
              <td><span className={`sh-delta ${m.delta > 0 ? "up" : "down"}`}>{m.delta > 0 ? "+" : "−"}{fmt(Math.abs(m.delta))}</span></td>
              <td className="sh-bal">{fmt(m.before)} <i>→</i> <strong>{fmt(m.after)}</strong></td>
              <td>{m.userName}</td>
              <td className="sh-note">{m.reason || "-"}{m.ref && <span className="sh-ref">{m.ref}</span>}</td>
              <td className="sh-act"><button type="button" className="sh-detail-btn" onClick={() => openDetail(m)} aria-label={`Lihat detail ${m.name}`} title="Lihat detail">Detail <i>›</i></button></td>
            </tr>)}</tbody>
          </table></div>
          <div className="sh-foot"><span>Menampilkan <strong>{fmt(visibleRows.length)}</strong> dari <strong>{fmt(totals.count)}</strong> catatan{!showAll && hasMore && <> · {PREVIEW} terbaru</>}</span>{hasMore && (showAll
            ? <button className="secondary-btn" onClick={collapse}>Tampilkan {PREVIEW} terbaru saja <span>↑</span></button>
            : <button className="secondary-btn" onClick={() => void loadAll()} disabled={more}>{more ? "Memuat…" : <>Lihat semua ({fmt(totals.count)}) <span>↓</span></>}</button>)}</div>
        </>}
    </section>
    {detail && <Portal><div className="modal-backdrop sh-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) closeDetail(); }}><section className="product-modal sh-modal" role="dialog" aria-modal="true" aria-labelledby="sh-detail-title">
      <div className="modal-heading"><div><div className="eyebrow">DETAIL RIWAYAT STOK</div><h2 id="sh-detail-title">{detail.name}</h2></div><button className="close-btn" onClick={closeDetail} aria-label="Tutup">×</button></div>
      <div className="sh-d-hero"><span className={`sh-pill t-${detail.type}`}>{MOVEMENT_LABEL[detail.type]}</span><span className={`sh-d-delta ${detail.delta > 0 ? "up" : "down"}`}>{detail.delta > 0 ? "+" : "−"}{fmt(Math.abs(detail.delta))} unit</span></div>
      <dl className="sh-d-list">
        <div><dt>WAKTU</dt><dd>{whenLong.format(new Date(detail.createdAt))}</dd></div>
        <div><dt>PRODUK</dt><dd>{detail.name}<small>SKU: {detail.sku}</small></dd></div>
        <div><dt>JENIS</dt><dd>{MOVEMENT_LABEL[detail.type]}</dd></div>
        <div><dt>PERUBAHAN</dt><dd><span className={`sh-delta ${detail.delta > 0 ? "up" : "down"}`}>{detail.delta > 0 ? "+" : "−"}{fmt(Math.abs(detail.delta))}</span></dd></div>
        <div><dt>STOK</dt><dd className="sh-bal">{fmt(detail.before)} <i>→</i> <strong>{fmt(detail.after)}</strong></dd></div>
        <div><dt>OLEH</dt><dd>{detail.userName}</dd></div>
        <div className="wide"><dt>KETERANGAN</dt><dd>{detail.reason || "-"}{detail.ref && <small>Ref: {detail.ref}</small>}</dd></div>
      </dl>
      <div className="modal-actions"><button className="secondary-btn" onClick={() => { onSkuChange(detail.sku); closeDetail(); }}>Riwayat produk ini</button><button className="primary-btn" onClick={closeDetail}>Tutup</button></div>
    </section></div></Portal>}
  </div>;
}
