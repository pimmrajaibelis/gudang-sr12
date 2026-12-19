"use client";

import Portal from "./Portal";
import { useEffect, useMemo, useRef, useState } from "react";
import Mascot from "./Mascot";

/**
 * Keuangan sederhana (PRD SR12 v0.4, bagian 3.4):
 * Ringkasan · Pemasukan · Pengeluaran · Riwayat.
 * TANPA transfer antar-akun, jurnal, buku besar, atau rekonsiliasi.
 * Saldo = saldo awal + pemasukan terkonfirmasi − pengeluaran terkonfirmasi.
 * Pesanan/invoice yang belum dikonfirmasi lunas TIDAK dihitung sebagai uang masuk.
 */

type Inv = { id: string; invoiceNo: string; name: string; quantity: number; price: number; receiver: string; createdAt: string };
type Kind = "in" | "out";
type Entry = {
  id: string; kind: Kind; date: string; category: string; note: string; ref: string; amount: number;
  source: "manual" | "invoice" | "demo" | "pos"; invoiceId?: string; createdAt: string;
  voided?: { reason: string; at: string };
};
/** Transaksi Kasir dari server. Dihitung langsung ke Keuangan (tidak disalin ke localStorage), jadi tidak mungkin tercatat dobel. */
type PosSale = { id: string; receiptNo: string; method: string; total: number; cashierName: string; createdAt: string; voidedAt: string | null; voidReason: string | null; returns: { id: string; returnNo: string; refund: number; refundMethod: string; reason: string; createdAt: string }[] };
type Store = { opening: number; entries: Entry[] };
type Tab = "summary" | "in" | "out" | "history";
type PeriodId = "day" | "week" | "days30" | "month";

const KEY = "gudangsync-finance-v1";
const IN_CATS = ["Penjualan", "Pemasukan lain"];
const OUT_CATS = ["Pembelian barang", "Operasional", "Ongkir & transportasi", "Listrik, air & internet", "Sewa", "Kemasan", "Pengembalian dana", "Lainnya"];
const PERIODS: { id: PeriodId; label: string }[] = [
  { id: "day", label: "Hari ini" }, { id: "week", label: "7 hari" }, { id: "days30", label: "30 hari" }, { id: "month", label: "Bulan ini" },
];

const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const money = (n: number) => idr.format(n);
const pctFmt = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
const dayLabel = (dn: number) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(dn * 86400000));
const rangeLabel = (a: number, b: number) => (a === b ? dayLabel(a) : `${dayLabel(a)} – ${dayLabel(b)}`);

/* ---------- tanggal (per hari, zona waktu perangkat) ---------- */
const dnOf = (s: string) => { const [y, m, d] = s.split("-").map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); };
const strOf = (dn: number) => new Date(dn * 86400000).toISOString().slice(0, 10);
const localDate = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const todayDn = () => { const n = new Date(); return Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 86400000); };

type Range = { start: number; end: number; pStart: number; pEnd: number };
function rangeOf(id: PeriodId, today: number): Range {
  if (id === "day") return { start: today, end: today, pStart: today - 1, pEnd: today - 1 };
  if (id === "week") return { start: today - 6, end: today, pStart: today - 13, pEnd: today - 7 };
  if (id === "days30") return { start: today - 29, end: today, pStart: today - 59, pEnd: today - 30 };
  const t = new Date(today * 86400000);
  const start = Math.floor(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1) / 86400000);
  const pStart = Math.floor(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - 1, 1) / 86400000);
  // bandingkan dengan rentang hari yang sama di bulan lalu agar adil (bukan satu bulan penuh)
  return { start, end: today, pStart, pEnd: Math.min(pStart + (today - start), start - 1) };
}

const active = (e: Entry) => !e.voided;
const sum = (list: Entry[], kind: Kind, a: number, b: number, cat?: string) =>
  list.reduce((t, e) => { if (!active(e) || e.kind !== kind) return t; const d = dnOf(e.date); return d >= a && d <= b && (!cat || e.category === cat) ? t + e.amount : t; }, 0);
const count = (list: Entry[], a: number, b: number) => list.filter((e) => active(e) && dnOf(e.date) >= a && dnOf(e.date) <= b).length;

/* ---------- animasi angka ---------- */
function useCountUp(target: number) {
  const [v, setV] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const calm = document.documentElement.dataset.calm === "on" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = prev.current; prev.current = target;
    if (calm || from === target) { setV(target); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / 750); setV(Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return v;
}
function Money({ value }: { value: number }) { const v = useCountUp(value); return <>{money(v)}</>; }

/* ---------- pembanding + / − ---------- */
function Delta({ cur, prev, goodWhenUp = true }: { cur: number; prev: number; goodWhenUp?: boolean }) {
  const diff = cur - prev;
  const dir = diff === 0 ? "flat" : diff > 0 ? "up" : "down";
  const tone = dir === "flat" ? "" : (dir === "up") === goodWhenUp ? "good" : "bad";
  const pct = prev === 0 ? null : (diff / Math.abs(prev)) * 100;
  const sign = diff > 0 ? "+" : diff < 0 ? "-" : "";
  return <span className={`fin-delta ${dir} ${tone}`}>
    <i aria-hidden="true">{dir === "up" ? "▲" : dir === "down" ? "▼" : "＝"}</i>
    {dir === "flat" ? "Sama" : `${sign}${money(Math.abs(diff))}`}
    {pct !== null && dir !== "flat" && <em>({sign}{pctFmt.format(Math.abs(pct))}%)</em>}
    {prev === 0 && cur !== 0 && <em>baru</em>}
  </span>;
}

/* ---------- sub-komponen (di luar komponen utama agar tidak di-remount tiap render) ---------- */
function Stat({ title, icon, iconCls, value, cur, prev, good, foot, i }: { title: string; icon: string; iconCls: string; value: number; cur: number; prev: number; good: boolean; foot: string; i: number }) {
  return <article className="stat-card fin-stat" style={{ animationDelay: `${i * 70}ms` }}>
    <div className="stat-top"><span>{title}</span><span className={`stat-icon ${iconCls}`}>{icon}</span></div>
    <div className="stat-value money-value"><Money value={value} /></div>
    <div className="fin-delta-row"><Delta cur={cur} prev={prev} goodWhenUp={good} /></div>
    <div className="stat-foot fin-foot">{foot}</div>
  </article>;
}

function EntryTable({ list, showKind, canWrite, onVoid }: { list: Entry[]; showKind?: boolean; canWrite: boolean; onVoid: (e: Entry) => void }) {
  if (list.length === 0) return <div className="empty-state"><Mascot pose="empty" size={96} /><strong>Belum ada catatan</strong><p>Tidak ada transaksi pada periode ini.</p></div>;
  return <div className="table-scroll"><table className="fin-table"><thead><tr><th>TANGGAL</th>{showKind && <th>JENIS</th>}<th>KATEGORI</th><th>KETERANGAN</th><th>NOMINAL</th><th>STATUS</th><th/></tr></thead><tbody>
    {list.map((e, i) => <tr key={e.id} className={`fin-row ${e.voided ? "voided" : ""}`} style={{ animationDelay: `${Math.min(i, 12) * 28}ms` }}>
      <td className="date-cell">{dayLabel(dnOf(e.date))} {e.date.slice(0, 4)}</td>
      {showKind && <td><span className={`fin-kind ${e.kind}`}>{e.kind === "in" ? "↓ Masuk" : "↑ Keluar"}</span></td>}
      <td><span className="category-pill">{e.category}</span></td>
      <td className="fin-note"><strong>{e.note || "—"}</strong>{e.ref && <small>{e.ref}</small>}{e.voided && <small className="fin-void-reason">Dibatalkan: {e.voided.reason}</small>}</td>
      <td className={`fin-amt ${e.kind}`}>{e.kind === "in" ? "+" : "-"}{money(e.amount)}</td>
      <td>{e.voided ? <span className="fin-badge void">Dibatalkan</span> : <span className="fin-badge ok"><i/>Terkonfirmasi</span>}{e.source === "demo" && <span className="fin-badge demo">Contoh</span>}{e.source === "pos" && <span className="fin-badge demo" title="Otomatis dari menu Kasir. Batalkan atau retur lewat menu Kasir.">Kasir</span>}</td>
      <td><div className="row-actions">{canWrite && !e.voided && e.source !== "pos" && <button onClick={() => onVoid(e)} title="Batalkan catatan (wajib alasan)" aria-label="Batalkan catatan">↺</button>}</div></td>
    </tr>)}
  </tbody></table></div>;
}

function Breakdown({ kind, rows, max }: { kind: Kind; rows: { c: string; cur: number; prev: number }[]; max: number }) {
  if (rows.length === 0) return <p className="fin-empty-line">Belum ada data kategori.</p>;
  return <div className="fin-cats">{rows.map((x, i) => <div className="fin-cat" key={x.c} style={{ ["--i" as string]: i }}>
    <div className="fin-cat-top"><span>{x.c}</span><strong>{money(x.cur)}</strong></div>
    <div className="fin-track"><b className={kind} style={{ width: `${Math.max(2, (x.cur / max) * 100)}%` }} /></div>
    <div className="fin-cat-foot"><Delta cur={x.cur} prev={x.prev} goodWhenUp={kind === "in"} /><small>sebelumnya {money(x.prev)}</small></div>
  </div>)}</div>;
}

/* ---------- data contoh (deterministik) ---------- */
function makeDemo(today: number): Entry[] {
  let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const out: Entry[] = []; const notes: Record<string, string[]> = {
    "Penjualan": ["Penjualan toko", "Pesanan WhatsApp", "Pesanan Shopee (cair)", "Pelanggan langganan"],
    "Pemasukan lain": ["Jasa antar", "Kelebihan bayar pelanggan"],
    "Pembelian barang": ["Kulak kopi dari pemasok", "Restok gula aren", "Restok botol minum"],
    "Operasional": ["Alat tulis & nota", "Perawatan rak"], "Ongkir & transportasi": ["Ongkir kurir", "Bensin pickup"],
    "Listrik, air & internet": ["Token listrik", "Internet bulanan"], "Kemasan": ["Plastik & lakban"], "Pengembalian dana": ["Refund barang rusak"], "Sewa": ["Sewa gudang"], "Lainnya": ["Konsumsi tim"],
  };
  const pick = (c: string) => notes[c][Math.floor(rnd() * notes[c].length)];
  const add = (kind: Kind, d: number, category: string, amount: number) => out.push({ id: crypto.randomUUID(), kind, date: strOf(d), category, note: pick(category), ref: "", amount: Math.round(amount / 1000) * 1000, source: "demo", createdAt: new Date().toISOString() });
  for (let i = 0; i < 62; i++) {
    const d = today - i; const trend = 1 + (62 - i) / 400;
    if (rnd() < 0.72) add("in", d, "Penjualan", (150000 + rnd() * 1900000) * trend);
    if (rnd() < 0.12) add("in", d, "Pemasukan lain", 50000 + rnd() * 250000);
    if (rnd() < 0.42) add("out", d, ["Pembelian barang", "Operasional", "Ongkir & transportasi", "Kemasan", "Lainnya"][Math.floor(rnd() * 5)], 40000 + rnd() * 1300000);
    if (rnd() < 0.05) add("out", d, "Pengembalian dana", 30000 + rnd() * 200000);
  }
  add("out", today - 3, "Listrik, air & internet", 480000); add("out", today - 33, "Listrik, air & internet", 455000);
  add("out", today - 8, "Sewa", 2500000); add("out", today - 38, "Sewa", 2500000);
  return out;
}

/* ================================================================ */
export default function FinancePanel({ invoices, canWrite, onToast }: { invoices: Inv[]; canWrite: boolean; onToast: (m: string) => void }) {
  const [store, setStore] = useState<Store>({ opening: 0, entries: [] });
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>("summary");
  const [period, setPeriod] = useState<PeriodId>("month");
  const [today, setToday] = useState<number>(0);
  const [form, setForm] = useState<{ open: boolean; kind: Kind; date: string; category: string; amount: string; note: string; ref: string }>({ open: false, kind: "in", date: "", category: "Penjualan", amount: "", note: "", ref: "" });
  const [voiding, setVoiding] = useState<Entry | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [editOpening, setEditOpening] = useState<string | null>(null);
  const [posSales, setPosSales] = useState<PosSale[]>([]);
  const [hq, setHq] = useState(""); const [hKind, setHKind] = useState<"all" | Kind>("all"); const [hFrom, setHFrom] = useState(""); const [hTo, setHTo] = useState("");

  useEffect(() => {
    setToday(todayDn());
    try { const raw = localStorage.getItem(KEY); if (raw) { const p = JSON.parse(raw) as Partial<Store>; setStore({ opening: Number(p.opening) || 0, entries: Array.isArray(p.entries) ? p.entries : [] }); } } catch { onToast("Data keuangan lokal tidak dapat dibaca."); }
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (loaded) { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} } }, [store, loaded]);
  useEffect(() => {
    let off = false;
    fetch("/api/pos?finance=1", { cache: "no-store" }).then((r) => r.json()).then((d: { ok: boolean; sales?: PosSale[] }) => { if (!off && d.ok && d.sales) setPosSales(d.sales); }).catch(() => { if (!off) onToast("Transaksi Kasir belum bisa dimuat ke Keuangan."); });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { opening } = store;
  /* Pemasukan = pembayaran Kasir yang lunas (batal tidak dihitung); retur = pengeluaran "Pengembalian dana" terhubung ke struk asal. */
  const posEntries = useMemo<Entry[]>(() => posSales.flatMap((sale) => {
    const out: Entry[] = [];
    if (sale.total > 0) out.push({ id: `pos-${sale.id}`, kind: "in", date: localDate(sale.createdAt), category: "Penjualan", note: `Kasir ${sale.cashierName} · ${sale.method}`, ref: sale.receiptNo, amount: sale.total, source: "pos", createdAt: sale.createdAt, ...(sale.voidedAt ? { voided: { reason: sale.voidReason || "Dibatalkan di Kasir", at: sale.voidedAt } } : {}) });
    for (const r of sale.returns) if (r.refund > 0) out.push({ id: `ret-${r.id}`, kind: "out", date: localDate(r.createdAt), category: "Pengembalian dana", note: `Retur ${sale.receiptNo} · ${r.reason} (${r.refundMethod})`, ref: r.returnNo, amount: r.refund, source: "pos", createdAt: r.createdAt });
    return out;
  }), [posSales]);
  const entries = useMemo(() => [...posEntries, ...store.entries], [posEntries, store.entries]);
  const r = useMemo(() => rangeOf(period, today || todayDn()), [period, today]);
  const T = today || todayDn();

  /* angka periode ini vs sebelumnya */
  const m = useMemo(() => {
    const inC = sum(entries, "in", r.start, r.end), inP = sum(entries, "in", r.pStart, r.pEnd);
    const outC = sum(entries, "out", r.start, r.end), outP = sum(entries, "out", r.pStart, r.pEnd);
    const bal = (upTo: number) => opening + sum(entries, "in", -1e9, upTo) - sum(entries, "out", -1e9, upTo);
    return { inC, inP, outC, outP, netC: inC - outC, netP: inP - outP, balC: bal(T), balP: bal(r.pEnd), nC: count(entries, r.start, r.end), nP: count(entries, r.pStart, r.pEnd) };
  }, [entries, opening, r, T]);

  /* invoice yang belum dikonfirmasi lunas = belum jadi uang masuk */
  const pending = useMemo(() => invoices.filter((inv) => !entries.some((e) => e.invoiceId === inv.id && active(e))), [invoices, entries]);
  const pendingTotal = pending.reduce((t, i) => t + i.price * i.quantity, 0);

  /* grafik batang per hari (dikelompokkan bila terlalu banyak) */
  const bars = useMemo(() => {
    const cStart = period === "day" ? T - 6 : r.start;
    const days: number[] = []; for (let d = cStart; d <= r.end; d++) days.push(d);
    const size = Math.max(1, Math.ceil(days.length / 15));
    const out: { a: number; b: number; inn: number; out: number }[] = [];
    for (let i = 0; i < days.length; i += size) { const a = days[i], b = days[Math.min(i + size - 1, days.length - 1)]; out.push({ a, b, inn: sum(entries, "in", a, b), out: sum(entries, "out", a, b) }); }
    const max = Math.max(1, ...out.flatMap((x) => [x.inn, x.out]));
    return { list: out, max };
  }, [entries, r, period, T]);

  /* ---------- aksi ---------- */
  const openForm = (kind: Kind) => { if (!canWrite) { onToast("Role Anda tidak bisa mencatat transaksi keuangan."); return; } setForm({ open: true, kind, date: strOf(T), category: kind === "in" ? IN_CATS[0] : OUT_CATS[0], amount: "", note: "", ref: "" }); };
  function saveForm() {
    if (!canWrite) return;
    const amount = Number(form.amount);
    if (!form.date || dnOf(form.date) > T) { onToast("Tanggal tidak valid atau di masa depan."); return; }
    if (!form.amount.trim() || !Number.isFinite(amount) || !Number.isInteger(amount) || amount < 1) { onToast("Nominal harus bilangan bulat minimal Rp1."); return; }
    if (form.kind === "out" && !form.note.trim()) { onToast("Keterangan pengeluaran wajib diisi."); return; }
    const e: Entry = { id: crypto.randomUUID(), kind: form.kind, date: form.date, category: form.category, note: form.note.trim(), ref: form.ref.trim(), amount, source: "manual", createdAt: new Date().toISOString() };
    setStore((s) => ({ ...s, entries: [e, ...s.entries] })); setForm((f) => ({ ...f, open: false }));
    onToast(form.kind === "in" ? "Pemasukan dicatat. Saldo diperbarui." : "Pengeluaran dicatat. Saldo diperbarui.");
  }
  function confirmInvoice(inv: Inv) {
    if (!canWrite) { onToast("Role Anda tidak bisa mengonfirmasi pembayaran."); return; }
    const e: Entry = { id: crypto.randomUUID(), kind: "in", date: strOf(T), category: "Penjualan", note: `Pembayaran ${inv.name} × ${inv.quantity}`, ref: `${inv.invoiceNo} · ${inv.receiver}`, amount: inv.price * inv.quantity, source: "invoice", invoiceId: inv.id, createdAt: new Date().toISOString() };
    setStore((s) => ({ ...s, entries: [e, ...s.entries] })); onToast(`${inv.invoiceNo} dikonfirmasi lunas dan masuk ke pemasukan.`);
  }
  const askVoid = (e: Entry) => { setVoiding(e); setVoidReason(""); };
  function doVoid() {
    if (!voiding) return;
    if (voidReason.trim().length < 3) { onToast("Alasan pembatalan wajib diisi."); return; }
    const id = voiding.id; const reason = voidReason.trim();
    setStore((s) => ({ ...s, entries: s.entries.map((e) => e.id === id ? { ...e, voided: { reason, at: new Date().toISOString() } } : e) }));
    setVoiding(null); setVoidReason(""); onToast("Catatan dibatalkan. Riwayat tetap tersimpan.");
  }
  function saveOpening() {
    const v = Number(editOpening); if (editOpening === null) return;
    if (!Number.isFinite(v) || v < 0) { onToast("Saldo awal tidak boleh kosong atau negatif."); return; }
    setStore((s) => ({ ...s, opening: Math.round(v) })); setEditOpening(null); onToast("Saldo awal diperbarui.");
  }
  function loadDemo() { if (!canWrite) return; setStore((s) => ({ opening: s.opening || 5000000, entries: [...makeDemo(T), ...s.entries] })); onToast("Data contoh dimuat. Bisa dihapus kapan saja."); }
  function clearDemo() { if (!window.confirm("Hapus semua data contoh? Catatan asli Anda tidak terpengaruh.")) return; setStore((s) => ({ ...s, entries: s.entries.filter((e) => e.source !== "demo") })); onToast("Data contoh dihapus."); }
  function exportCsv() {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [["Tanggal", "Jenis", "Kategori", "Keterangan", "Referensi", "Nominal", "Status", "Alasan batal"], ...[...entries].sort((a, b) => a.date.localeCompare(b.date)).map((e) => [e.date, e.kind === "in" ? "Pemasukan" : "Pengeluaran", e.category, e.note, e.ref, e.amount, e.voided ? "Dibatalkan" : "Terkonfirmasi", e.voided?.reason ?? ""])];
    const url = URL.createObjectURL(new Blob(["\uFEFF" + rows.map((x) => x.map(esc).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a"); a.href = url; a.download = `gudangsync-keuangan-${strOf(T)}.csv`; a.click(); URL.revokeObjectURL(url); onToast("Riwayat keuangan diekspor ke CSV.");
  }

  const hasDemo = entries.some((e) => e.source === "demo");
  const prevLabel = rangeLabel(r.pStart, r.pEnd);
  const curLabel = rangeLabel(r.start, r.end);
  const key = `${tab}-${period}`;

  /* daftar untuk tab pemasukan/pengeluaran (periode terpilih) */
  const periodList = (kind: Kind) => entries.filter((e) => e.kind === kind && dnOf(e.date) >= r.start && dnOf(e.date) <= r.end).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const catRows = (kind: Kind) => {
    const cats = Array.from(new Set(entries.filter((e) => e.kind === kind && active(e)).map((e) => e.category)));
    const rows = cats.map((c) => ({ c, cur: sum(entries, kind, r.start, r.end, c), prev: sum(entries, kind, r.pStart, r.pEnd, c) })).filter((x) => x.cur || x.prev).sort((a, b) => b.cur - a.cur);
    return { rows, max: Math.max(1, ...rows.map((x) => x.cur)) };
  };

  const historyList = useMemo(() => entries.filter((e) => {
    if (hKind !== "all" && e.kind !== hKind) return false;
    if (hFrom && e.date < hFrom) return false; if (hTo && e.date > hTo) return false;
    const q = hq.trim().toLowerCase(); return !q || `${e.category} ${e.note} ${e.ref}`.toLowerCase().includes(q);
  }).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)), [entries, hKind, hFrom, hTo, hq]);

  if (!loaded) return <div className="fin-loading"><Mascot pose="carry" size={90} /><span>Memuat keuangan…</span></div>;

  return <>
    <div className="page-heading"><div><div className="eyebrow">KEUANGAN SEDERHANA</div><h1>Keuangan</h1><p>Pemasukan, pengeluaran, saldo, dan riwayat. Hanya uang yang benar-benar diterima atau dibayarkan yang dihitung.</p></div>
      {canWrite && <div className="fin-top-actions"><button className="secondary-btn" onClick={() => openForm("out")}>↑ Catat pengeluaran</button><button className="primary-btn" onClick={() => openForm("in")}><span>＋</span> Catat pemasukan</button></div>}</div>

    <div className="fin-controls">
      <div className="seg fin-tabs" role="tablist" aria-label="Bagian keuangan">{([["summary", "Ringkasan"], ["in", "Pemasukan"], ["out", "Pengeluaran"], ["history", "Riwayat"]] as [Tab, string][]).map(([id, t]) => <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>{t}</button>)}</div>
      {tab !== "history" && <div className="seg fin-periods" role="group" aria-label="Periode">{PERIODS.map((p) => <button key={p.id} className={period === p.id ? "on" : ""} aria-pressed={period === p.id} onClick={() => setPeriod(p.id)}>{p.label}</button>)}</div>}
    </div>

    {entries.length === 0 && <section className="card fin-welcome"><Mascot pose="wave" size={120} /><div><h2>Belum ada catatan keuangan</h2><p>Catat pemasukan dan pengeluaran pertama Anda, atau muat data contoh untuk melihat bagaimana ringkasan dan pembandingnya bekerja.</p><div className="fin-welcome-actions">{canWrite && <button className="primary-btn" onClick={() => openForm("in")}><span>＋</span> Catat pemasukan</button>}{canWrite && <button className="secondary-btn" onClick={loadDemo}>Isi data contoh</button>}</div></div></section>}

    <div className="fin-view" key={key}>
    {tab === "summary" && <>
      <p className="fin-compare-note"><span>Periode <strong>{curLabel}</strong> dibandingkan dengan <strong>{prevLabel}</strong></span><span className="fin-legend"><i className="good"/>hijau = kabar baik</span><span className="fin-legend"><i className="bad"/>merah = perlu perhatian</span></p>
      <div className="stats-grid fin-stats">
        <Stat i={0} title="Pemasukan" icon="↓" iconCls="green" value={m.inC} cur={m.inC} prev={m.inP} good foot={`vs ${money(m.inP)} sebelumnya`} />
        <Stat i={1} title="Pengeluaran" icon="↑" iconCls="amber" value={m.outC} cur={m.outC} prev={m.outP} good={false} foot={`vs ${money(m.outP)} sebelumnya`} />
        <Stat i={2} title="Selisih bersih" icon="±" iconCls="blue" value={m.netC} cur={m.netC} prev={m.netP} good foot="Pemasukan − pengeluaran" />
        <Stat i={3} title="Saldo sederhana" icon="Rp" iconCls="violet" value={m.balC} cur={m.balC} prev={m.balP} good foot={`vs ${money(m.balP)} di ${dayLabel(r.pEnd)}`} />
      </div>

      <div className="fin-grid">
        <section className="card fin-chart-card"><div className="card-heading"><div><h2>Arus kas {period === "day" ? "7 hari terakhir" : curLabel}</h2><p>Pemasukan dan pengeluaran terkonfirmasi per {bars.list.length && bars.list[0].a !== bars.list[0].b ? "beberapa hari" : "hari"}</p></div><div className="fin-chart-legend"><span><i className="in"/>Masuk</span><span><i className="out"/>Keluar</span></div></div>
          <div className="fin-chart" role="img" aria-label="Grafik batang pemasukan dan pengeluaran">{bars.list.map((b, i) => <div className="fin-col" key={b.a} style={{ ["--i" as string]: i }} title={`${rangeLabel(b.a, b.b)}\nMasuk ${money(b.inn)}\nKeluar ${money(b.out)}`}>
            <div className="fin-bars"><span className="fin-bar in" style={{ height: `${(b.inn / bars.max) * 100}%` }}/><span className="fin-bar out" style={{ height: `${(b.out / bars.max) * 100}%` }}/></div>
            <small>{b.a === b.b ? new Date(b.a * 86400000).getUTCDate() : `${new Date(b.a * 86400000).getUTCDate()}–${new Date(b.b * 86400000).getUTCDate()}`}</small></div>)}</div></section>

        <section className="card fin-pending-card"><div className="card-heading"><div><h2>Menunggu konfirmasi</h2><p>Invoice belum dihitung sebagai uang masuk</p></div><span className="count-badge">{pending.length}</span></div>
          {pending.length ? <><div className="fin-pending-total"><span>Nilai belum diterima</span><strong>{money(pendingTotal)}</strong></div><div className="fin-pending-list">{pending.slice(0, 5).map((inv) => <div className="fin-pending-item" key={inv.id}><div className="invoice-icon">INV</div><div className="low-info"><strong>{inv.invoiceNo}</strong><span>{inv.receiver} · {money(inv.price * inv.quantity)}</span></div>{canWrite && <button className="secondary-btn fin-confirm" onClick={() => confirmInvoice(inv)}>Lunas ✓</button>}</div>)}{pending.length > 5 && <small className="fin-more">+{pending.length - 5} invoice lainnya</small>}</div></>
            : <div className="empty-state"><Mascot pose="celebrate" size={96} /><strong>Semua terkonfirmasi</strong><p>{invoices.length ? "Semua invoice sudah dikonfirmasi lunas." : "Invoice dari menu Keluarkan Barang akan muncul di sini."}</p></div>}</section>
      </div>

      <section className="card fin-compare-card"><div className="card-heading"><div><h2>Pembanding periode</h2><p>Selisih ditampilkan dengan tanda + atau −</p></div></div>
        <div className="table-scroll"><table className="fin-table"><thead><tr><th>POS</th><th>{curLabel.toUpperCase()}</th><th>{prevLabel.toUpperCase()}</th><th>SELISIH (+/−)</th></tr></thead><tbody>
          {([["Pemasukan", m.inC, m.inP, true, true], ["Pengeluaran", m.outC, m.outP, false, true], ["Selisih bersih", m.netC, m.netP, true, true], ["Saldo akhir periode", m.balC, m.balP, true, true], ["Jumlah transaksi", m.nC, m.nP, true, false]] as [string, number, number, boolean, boolean][]).map(([l, a, b, g, isMoney]) =>
            <tr key={l}><td><strong>{l}</strong></td><td>{isMoney ? money(a) : a}</td><td>{isMoney ? money(b) : b}</td><td>{isMoney ? <Delta cur={a} prev={b} goodWhenUp={g} /> : <span className={`fin-delta ${a === b ? "flat" : a > b ? "up good" : "down"}`}>{a === b ? "Sama" : `${a > b ? "+" : "-"}${Math.abs(a - b)}`}</span>}</td></tr>)}
        </tbody></table></div></section>

      <section className="card fin-opening"><div><h2>Saldo awal</h2><p>Saldo = saldo awal + pemasukan terkonfirmasi − pengeluaran terkonfirmasi. Dana marketplace yang belum dicairkan tidak dihitung.</p></div>
        {editOpening === null ? <div className="fin-opening-view"><strong>{money(opening)}</strong>{canWrite && <button className="secondary-btn" onClick={() => setEditOpening(String(opening))}>Ubah</button>}</div>
          : <div className="fin-opening-edit"><input type="number" min="0" step="1" value={editOpening} onChange={(e) => setEditOpening(e.target.value)} onKeyDown={(e) => { if (["-", "e", "E"].includes(e.key)) e.preventDefault(); if (e.key === "Enter") saveOpening(); }} aria-label="Saldo awal" autoFocus/><button className="primary-btn" onClick={saveOpening}>Simpan</button><button className="secondary-btn" onClick={() => setEditOpening(null)}>Batal</button></div>}</section>
    </>}

    {(tab === "in" || tab === "out") && (() => { const k = tab as Kind; const cur = k === "in" ? m.inC : m.outC; const prev = k === "in" ? m.inP : m.outP; const list = periodList(k); const cr = catRows(k); return <>
      <section className={`card fin-hero ${k}`}><div><div className="eyebrow">{k === "in" ? "TOTAL PEMASUKAN" : "TOTAL PENGELUARAN"} · {curLabel.toUpperCase()}</div><div className="fin-hero-value"><Money value={cur} /></div><div className="fin-hero-cmp"><Delta cur={cur} prev={prev} goodWhenUp={k === "in"} /><span>dibanding {prevLabel}: {money(prev)}</span></div></div>
        {canWrite && <button className={k === "in" ? "primary-btn" : "secondary-btn"} onClick={() => openForm(k)}>{k === "in" ? "＋ Catat pemasukan" : "＋ Catat pengeluaran"}</button>}</section>
      <div className="fin-grid fin-grid-even">
        <section className="card fin-cats-card"><div className="card-heading"><div><h2>Per kategori</h2><p>Dengan pembanding terhadap periode sebelumnya</p></div></div><Breakdown kind={k} rows={cr.rows} max={cr.max} /></section>
        <section className="card full-table-card fin-list-card"><div className="card-heading"><div><h2>{k === "in" ? "Daftar pemasukan" : "Daftar pengeluaran"}</h2><p>{list.length} catatan pada periode ini{k === "in" ? " · penjualan masuk saat pembayaran dikonfirmasi" : ""}</p></div></div><EntryTable list={list} canWrite={canWrite} onVoid={askVoid} /></section>
      </div></>; })()}

    {tab === "history" && <>
      <div className="toolbar fin-hist-tools"><div className="search-box"><span>⌕</span><input value={hq} onChange={(e) => setHq(e.target.value)} placeholder="Cari kategori, keterangan, referensi..."/></div>
        <select value={hKind} onChange={(e) => setHKind(e.target.value as "all" | Kind)} aria-label="Jenis"><option value="all">Semua jenis</option><option value="in">Pemasukan</option><option value="out">Pengeluaran</option></select>
        <label className="fin-date">Dari<input type="date" value={hFrom} max={hTo || strOf(T)} onChange={(e) => setHFrom(e.target.value)}/></label><label className="fin-date">Sampai<input type="date" value={hTo} min={hFrom} max={strOf(T)} onChange={(e) => setHTo(e.target.value)}/></label>
        <button className="secondary-btn" onClick={exportCsv} disabled={!entries.length}>↓ Ekspor CSV</button>{hasDemo && canWrite && <button className="danger-btn" onClick={clearDemo}>Hapus data contoh</button>}</div>
      <section className="card full-table-card"><div className="table-summary"><span>Menampilkan <strong>{historyList.length}</strong> dari <strong>{entries.length}</strong> catatan</span><span>Masuk <strong className="fin-pos">{money(sum(historyList, "in", -1e9, 1e9))}</strong> · Keluar <strong className="fin-neg">{money(sum(historyList, "out", -1e9, 1e9))}</strong></span></div><EntryTable list={historyList} showKind canWrite={canWrite} onVoid={askVoid} /></section></>}
    </div>

    {form.open && <Portal><div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setForm({ ...form, open: false }); }}><section className="product-modal" role="dialog" aria-modal="true" aria-labelledby="fin-title">
      <div className="modal-heading"><div><div className="eyebrow">KEUANGAN</div><h2 id="fin-title">{form.kind === "in" ? "Catat pemasukan" : "Catat pengeluaran"}</h2></div><button className="close-btn" onClick={() => setForm({ ...form, open: false })} aria-label="Tutup">×</button></div>
      <div className="seg fin-kind-seg"><button className={form.kind === "in" ? "on" : ""} onClick={() => setForm({ ...form, kind: "in", category: IN_CATS[0] })}>↓ Pemasukan</button><button className={form.kind === "out" ? "on" : ""} onClick={() => setForm({ ...form, kind: "out", category: OUT_CATS[0] })}>↑ Pengeluaran</button></div>
      <div className="form-grid">
        <label>Tanggal <b>*</b><input type="date" value={form.date} max={strOf(T)} onChange={(e) => setForm({ ...form, date: e.target.value })}/></label>
        <label>Kategori <b>*</b><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{(form.kind === "in" ? IN_CATS : OUT_CATS).map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="wide-field">Nominal (Rp) <b>*</b><input type="number" min="1" step="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} onKeyDown={(e) => { if (["-", "e", "E", ".", ","].includes(e.key)) e.preventDefault(); }} placeholder="0" autoFocus/></label>
        <label className="wide-field">Keterangan {form.kind === "out" && <b>*</b>}<input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder={form.kind === "out" ? "Contoh: Token listrik gudang" : "Contoh: Setoran penjualan toko"} maxLength={140}/></label>
        <label className="wide-field">Bukti / referensi (opsional)<input value={form.ref} onChange={(e) => setForm({ ...form, ref: e.target.value })} placeholder="No. nota, transfer, atau invoice" maxLength={80}/></label>
      </div>
      <p className="fin-form-hint">{form.kind === "in" ? "Catat hanya uang yang benar-benar sudah diterima." : "Catat hanya pembayaran yang benar-benar sudah dilakukan. Pembelian yang belum dibayar bukan pengeluaran kas."}</p>
      <div className="modal-actions"><button className="secondary-btn" onClick={() => setForm({ ...form, open: false })}>Batal</button><button className="primary-btn" onClick={saveForm}>Simpan</button></div></section></div></Portal>}

    {voiding && <Portal><div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setVoiding(null); }}><section className="product-modal" role="dialog" aria-modal="true" aria-labelledby="void-title">
      <div className="modal-heading"><div><div className="eyebrow">KOREKSI CATATAN</div><h2 id="void-title">Batalkan catatan?</h2></div><button className="close-btn" onClick={() => setVoiding(null)} aria-label="Tutup">×</button></div>
      <p className="fin-void-info"><strong>{voiding.category}</strong> · {voiding.kind === "in" ? "+" : "-"}{money(voiding.amount)}<br/>{voiding.note}</p>
      <div className="form-grid"><label className="wide-field">Alasan pembatalan <b>*</b><input value={voidReason} onChange={(e) => setVoidReason(e.target.value)} placeholder="Contoh: Salah input nominal" maxLength={140} autoFocus/></label></div>
      <p className="fin-form-hint">Catatan tidak dihapus. Statusnya menjadi Dibatalkan, tidak dihitung ke saldo, dan alasannya tetap terlihat di riwayat.</p>
      <div className="modal-actions"><button className="secondary-btn" onClick={() => setVoiding(null)}>Kembali</button><button className="danger-btn" onClick={doVoid}>Batalkan catatan</button></div></section></div></Portal>}
  </>;
}
