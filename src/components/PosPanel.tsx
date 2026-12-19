"use client";

import Portal from "./Portal";
import { useEffect, useRef, useState } from "react";
import type { ProductDTO } from "../lib/products";
import type { ShiftDTO } from "../lib/pos-shift";

export type SaleDTO = {
  id: string; receiptNo: string; method: string; subtotal: number; discount: number; total: number; paid: number;
  cashierName: string; createdAt: string; voidedAt: string | null; voidReason: string;
  items: { id: string; name: string; quantity: number; price: number }[];
  returns: ReturnDTO[];
};
export type ReturnDTO = {
  id: string; returnNo: string; refund: number; refundMethod: string; reason: string; createdByName: string; createdAt: string;
  items: { id: string; saleItemId: string | null; name: string; quantity: number; condition: string }[];
};
type Condition = "LAYAK" | "RUSAK";
type Method = "Tunai" | "Transfer" | "QRIS";

const PRESET_PCT = [1, 2, 5, 10, 15, 20, 25]; // tombol cepat bawaan
const PRESET_KEY = "gudangsync-pos-diskon-cepat";
const pctText = (n: number) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(n);
const money = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
const when = (s: string) => new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(s));
const sumQty = (list: ReturnDTO[], itemId: string) => list.reduce((t, r) => t + r.items.reduce((u, i) => u + (i.saleItemId === itemId ? i.quantity : 0), 0), 0);
const newRef = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export default function PosPanel({ products, canManage, onProducts, onToast }: { products: ProductDTO[]; canManage: boolean; onProducts: (p: ProductDTO[]) => void; onToast: (m: string) => void }) {
  const [tab, setTab] = useState<"sell" | "history" | "shift">("sell");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [method, setMethod] = useState<Method>("Tunai");
  const [paid, setPaid] = useState("");
  const [discount, setDiscount] = useState(""); // dalam persen
  const [customPct, setCustomPct] = useState<number[]>([]); // tombol cepat tambahan (disimpan di perangkat ini)
  const [newPct, setNewPct] = useState("");
  const [received, setReceived] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sales, setSales] = useState<SaleDTO[]>([]);
  const [receipt, setReceipt] = useState<SaleDTO | null>(null);
  const [voiding, setVoiding] = useState<SaleDTO | null>(null);
  const [reason, setReason] = useState("");
  const ref = useRef(newRef());
  // retur
  const [retSale, setRetSale] = useState<SaleDTO | null>(null);
  const [retQty, setRetQty] = useState<Record<string, number>>({});
  const [retCond, setRetCond] = useState<Record<string, Condition>>({});
  const [retMethod, setRetMethod] = useState<Method>("Tunai");
  const [retReason, setRetReason] = useState("");
  const retRef = useRef(newRef());
  // shift kasir
  const [shiftLoaded, setShiftLoaded] = useState(false);
  const [shift, setShift] = useState<ShiftDTO | null>(null);
  const [shiftHistory, setShiftHistory] = useState<ShiftDTO[]>([]);
  const [opening, setOpening] = useState("");
  const [counted, setCounted] = useState("");
  const [shiftNote, setShiftNote] = useState("");
  const [closing, setClosing] = useState(false);

  async function load() {
    try {
      const data = await (await fetch("/api/pos", { cache: "no-store" })).json();
      if (!data.ok) throw new Error(data.message);
      setSales(data.sales);
    } catch { onToast("Gagal memuat riwayat transaksi."); }
  }
  async function loadShift() {
    try {
      const data = await (await fetch("/api/pos/shift", { cache: "no-store" })).json();
      if (!data.ok) throw new Error(data.message);
      setShift(data.current); setShiftHistory(data.history); setShiftLoaded(true);
    } catch { onToast("Gagal memuat shift kasir."); }
  }
  useEffect(() => { void loadShift(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const free = (p: ProductDTO) => Math.max(0, p.stock - p.reserved);
  const q = query.trim().toLowerCase();
  const matches = products.filter((p) => !q || `${p.sku} ${p.name}`.toLowerCase().includes(q));
  const lines = Object.entries(cart).flatMap(([id, n]) => { const p = products.find((x) => x.id === id); return p ? [{ p, n }] : []; });
  const subtotal = lines.reduce((t, l) => t + l.p.price * l.n, 0);
  const pct = canManage ? Math.round(Math.min(100, Math.max(0, Number(discount) || 0)) * 100) / 100 : 0;
  const cut = Math.min(subtotal, Math.round((subtotal * pct) / 100)); // rumus sama dengan server
  const total = subtotal - cut;
  const change = (Number(paid) || 0) - total;
  const ready = lines.length > 0 && (method === "Tunai" ? change >= 0 : received);

  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(PRESET_KEY) || "[]"); if (Array.isArray(v)) setCustomPct(v.filter((x) => typeof x === "number" && x > 0 && x <= 100)); } catch { /* abaikan */ }
  }, []);
  const quick = [...new Set([...PRESET_PCT, ...customPct])].sort((a, b) => a - b);
  /** Batasi isian diskon: tidak negatif dan tidak lebih dari 100%. */
  function changeDiscount(v: string) {
    if (v === "") { setDiscount(""); return; }
    const n = Number(v);
    if (Number.isNaN(n)) return;
    setDiscount(n > 100 ? "100" : n < 0 ? "0" : v);
  }
  function saveCustom(list: number[]) { setCustomPct(list); try { localStorage.setItem(PRESET_KEY, JSON.stringify(list)); } catch { /* abaikan */ } }
  function addQuick() {
    const n = Math.round(Number(newPct.replace(",", ".")) * 100) / 100;
    if (!(n > 0) || n > 100) { onToast("Isi persen antara 0,01 sampai 100."); return; }
    if (quick.includes(n)) { onToast(`Tombol ${pctText(n)}% sudah ada.`); return; }
    saveCustom([...customPct, n]); setNewPct("");
  }

  function setQty(p: ProductDTO, n: number) {
    if (n > free(p)) { onToast(`Stok ${p.name} tersedia hanya ${free(p)}.`); n = free(p); }
    setCart((c) => { const next = { ...c }; if (n > 0) next[p.id] = n; else delete next[p.id]; return next; });
    ref.current = newRef(); setReceived(false);
  }
  function add(p: ProductDTO) {
    if (p.price <= 0) { onToast("Harga produk ini belum diisi."); return; }
    setQty(p, (cart[p.id] ?? 0) + 1);
  }
  /** Pemindai barcode mengetik kode lalu Enter: cocokkan SKU persis. */
  function scan() {
    const hit = products.find((p) => p.sku.toLowerCase() === q) ?? (matches.length === 1 ? matches[0] : undefined);
    if (hit) { add(hit); setQuery(""); } else onToast("Produk tidak ditemukan.");
  }

  async function send(url: string, verb: string, body: unknown) {
    setBusy(true);
    try {
      const data = await (await fetch(url, { method: verb, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
      if (!data.ok) { onToast(data.message || "Gagal memproses."); return null; }
      onProducts(data.products);
      void load();
      return data.sale as SaleDTO;
    } catch { onToast("Koneksi terputus. Coba lagi, transaksi tidak akan tercatat dobel."); return null; }
    finally { setBusy(false); }
  }
  async function pay() {
    const sale = await send("/api/pos", "POST", { clientRef: ref.current, method, discountPercent: pct, paid: method === "Tunai" ? Number(paid) : total, items: lines.map((l) => ({ productId: l.p.id, quantity: l.n })) });
    if (!sale) return;
    setReceipt(sale); setCart({}); setPaid(""); setDiscount(""); setReceived(false); ref.current = newRef();
  }
  async function doVoid() {
    if (!voiding) return;
    if (await send(`/api/pos/${voiding.id}`, "PATCH", { reason })) { setVoiding(null); setReason(""); onToast("Transaksi dibatalkan, stok dikembalikan."); }
  }

  /* ---------- retur ---------- */
  const left = (sale: SaleDTO, itemId: string, qty: number) => qty - sumQty(sale.returns, itemId);
  const canReturn = (s: SaleDTO) => !s.voidedAt && s.items.some((i) => left(s, i.id, i.quantity) > 0);
  function openReturn(sale: SaleDTO) {
    setRetSale(sale); setRetQty({}); setRetCond({}); setRetMethod("Tunai"); setRetReason(""); retRef.current = newRef();
  }
  const retLines = retSale ? retSale.items.flatMap((i) => { const n = retQty[i.id] ?? 0; return n > 0 ? [{ i, n, cond: retCond[i.id] ?? "LAYAK" as Condition }] : []; }) : [];
  const retRefund = (() => {
    if (!retSale || retLines.length === 0) return 0;
    const goods = retLines.reduce((t, l) => t + l.i.price * l.n, 0);
    const ratio = retSale.subtotal > 0 ? retSale.total / retSale.subtotal : 1;
    const already = retSale.returns.reduce((t, r) => t + r.refund, 0);
    return Math.max(0, Math.min(Math.round(goods * ratio), retSale.total - already));
  })();
  async function doReturn() {
    if (!retSale) return;
    setBusy(true);
    try {
      const body = { clientRef: retRef.current, saleId: retSale.id, reason: retReason.trim(), refundMethod: retMethod, items: retLines.map((l) => ({ saleItemId: l.i.id, quantity: l.n, condition: l.cond })) };
      const data = await (await fetch("/api/pos/returns", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
      if (!data.ok) { onToast(data.message || "Gagal menyimpan retur."); return; }
      if (data.products?.length) onProducts(data.products);
      setRetSale(null); void load(); void loadShift();
      onToast(`Retur dicatat. Kembalikan uang ${money(data.ret.refund)} (${retMethod}).`);
    } catch { onToast("Koneksi terputus. Coba lagi, retur tidak akan tercatat dobel."); }
    finally { setBusy(false); }
  }

  /* ---------- shift kasir ---------- */
  async function shiftCall(verb: "POST" | "PATCH", body: unknown, okMsg: string) {
    setBusy(true);
    try {
      const data = await (await fetch("/api/pos/shift", { method: verb, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
      if (!data.ok) { onToast(data.message || "Gagal memproses shift."); return false; }
      await loadShift(); onToast(okMsg); return true;
    } catch { onToast("Koneksi terputus. Coba lagi."); return false; }
    finally { setBusy(false); }
  }
  async function openShift() { if (await shiftCall("POST", { openingCash: Number(opening) }, "Kasir dibuka. Selamat bertugas!")) { setOpening(""); setTab("sell"); } }
  async function closeShift() {
    if (await shiftCall("PATCH", { countedCash: Number(counted), note: shiftNote.trim() }, "Kasir ditutup. Ringkasan shift tersimpan.")) { setCounted(""); setShiftNote(""); setClosing(false); }
  }
  const diff = shift && counted !== "" ? Number(counted) - shift.expectedCash : null;
  const diffTone = diff === null ? "" : diff === 0 ? "ok" : "bad";

  return <>
    <div className="page-heading"><div><h1>Kasir</h1><p>Pilih barang, terima pembayaran, cetak struk.</p></div></div>
    <div className="seg pos-tabs">
      <button className={tab === "sell" ? "on" : ""} onClick={() => setTab("sell")}>Transaksi baru</button>
      <button className={tab === "history" ? "on" : ""} onClick={() => setTab("history")}>Riwayat transaksi</button>
      <button className={tab === "shift" ? "on" : ""} onClick={() => setTab("shift")}>Shift kasir{shift && <span className="pos-dot" title="Shift terbuka" />}</button>
    </div>

    {tab === "sell" && shiftLoaded && !shift && <div className="pos-banner">Shift kasir belum dibuka, jadi uang di laci belum bisa dicocokkan saat tutup kasir. <button className="secondary-btn" onClick={() => setTab("shift")}>Buka kasir</button></div>}

    {tab === "sell" ? <div className="pos-layout">
      <section className="card pos-catalog">
        <input className="pos-input" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && q) scan(); }} placeholder="Pindai barcode atau cari nama / SKU" aria-label="Cari produk" />
        <div className="pos-grid">{matches.slice(0, 60).map((p) => <button key={p.id} className="pos-item" disabled={free(p) === 0} onClick={() => add(p)}>
          <strong>{p.name}</strong><small>{p.sku} · stok {free(p)}</small><span>{p.price > 0 ? money(p.price) : "Harga belum diisi"}</span>
        </button>)}</div>
        {matches.length === 0 && <p className="pos-note">Produk tidak ditemukan. Periksa data di Produk & Stok.</p>}
        {matches.length > 60 && <p className="pos-note">Menampilkan 60 dari {matches.length} produk. Ketik untuk mempersempit.</p>}
      </section>

      <section className="card pos-cart">
        <h2>Keranjang</h2>
        {lines.length === 0 && <p className="pos-note">Klik produk atau pindai barcode untuk menambahkan.</p>}
        {lines.map(({ p, n }) => <div className="pos-line" key={p.id}>
          <div><strong>{p.name}</strong><small>{money(p.price * n)}</small></div>
          <div className="pos-qty"><button onClick={() => setQty(p, n - 1)} aria-label="Kurangi">−</button><input type="number" min="1" value={n} onChange={(e) => setQty(p, Math.max(1, Math.floor(Number(e.target.value)) || 1))} aria-label={`Jumlah ${p.name}`} /><button onClick={() => setQty(p, n + 1)} aria-label="Tambah">＋</button><button onClick={() => setQty(p, 0)} aria-label="Hapus">×</button></div>
        </div>)}
        {canManage && <div className="pos-field">
          <label htmlFor="pos-diskon">Diskon (%)</label>
          <div className="pos-pct"><input id="pos-diskon" className="pos-input" type="number" inputMode="decimal" min="0" max="100" step="any" placeholder="0" value={discount} onChange={(e) => changeDiscount(e.target.value)} /><span>%</span></div>
          <div className="pos-chips" role="group" aria-label="Diskon cepat">
            {quick.map((v) => <span key={v} className={`pos-chip ${pct === v ? "on" : ""}`}><button type="button" onClick={() => setDiscount(pct === v ? "" : String(v))} aria-pressed={pct === v}>{pctText(v)}%</button>{customPct.includes(v) && !PRESET_PCT.includes(v) && <button type="button" className="pos-chip-x" onClick={() => saveCustom(customPct.filter((x) => x !== v))} aria-label={`Hapus tombol ${pctText(v)}%`}>×</button>}</span>)}
            {pct > 0 && <button type="button" className="pos-chip-clear" onClick={() => setDiscount("")}>Hapus diskon</button>}
          </div>
          <div className="pos-chip-add"><input className="pos-input" type="number" inputMode="decimal" min="0" max="100" step="any" placeholder="Tambah tombol, mis. 12,5" value={newPct} onChange={(e) => setNewPct(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addQuick(); }} aria-label="Persen untuk tombol cepat baru" /><button type="button" className="secondary-btn" onClick={addQuick}>＋ Tambah</button></div>
          {cut > 0 && <div className="pos-disc-line"><span>Potongan {pctText(pct)}%</span><strong>−{money(cut)}</strong></div>}
        </div>}
        <div className="pos-total"><span>Total</span><strong>{money(total)}</strong></div>
        <div className="seg">{(["Tunai", "Transfer", "QRIS"] as Method[]).map((m) => <button key={m} className={method === m ? "on" : ""} onClick={() => { setMethod(m); setReceived(false); }}>{m}</button>)}</div>
        {method === "Tunai" ? <>
          <label className="pos-field">Uang diterima (Rp)<input className="pos-input" type="number" min="0" value={paid} onChange={(e) => setPaid(e.target.value)} /></label>
          <div className="pos-change"><button className="secondary-btn" onClick={() => setPaid(String(total))}>Uang pas</button><span>{paid && (change >= 0 ? `Kembalian ${money(change)}` : `Kurang ${money(-change)}`)}</span></div>
        </> : <label className="pos-check"><input type="checkbox" checked={received} onChange={(e) => setReceived(e.target.checked)} /> Pembayaran {method} sudah saya cek dan diterima</label>}
        <button className="primary-btn pos-pay" disabled={!ready || busy} onClick={() => void pay()}>{busy ? "Menyimpan…" : "Bayar & simpan"}</button>
      </section>
    </div> : tab === "history" ? <section className="card full-table-card"><div className="table-scroll"><table><thead><tr><th>No. struk</th><th>Waktu</th><th>Kasir</th><th>Metode</th><th>Total</th><th>Status</th><th /></tr></thead><tbody>
      {sales.map((s) => { const refunded = s.returns.reduce((t, r) => t + r.refund, 0); return <tr key={s.id}><td>{s.receiptNo}</td><td>{when(s.createdAt)}</td><td>{s.cashierName}</td><td>{s.method}</td><td>{money(s.total)}</td>
        <td title={s.voidReason ?? ""}>{s.voidedAt ? `Dibatalkan: ${s.voidReason}` : s.returns.length ? <>Lunas<small className="pos-sub">Retur {s.returns.length}× · dikembalikan {money(refunded)}</small></> : "Lunas"}</td>
        <td className="pos-actions"><button className="secondary-btn" onClick={() => setReceipt(s)}>Struk</button> {canManage && canReturn(s) && <button className="secondary-btn" onClick={() => openReturn(s)}>Retur</button>} {canManage && !s.voidedAt && s.returns.length === 0 && <button className="danger-btn" onClick={() => { setVoiding(s); setReason(""); }}>Batalkan</button>}</td></tr>; })}
    </tbody></table></div>{sales.length === 0 && <p className="pos-note">Belum ada transaksi.</p>}</section> : <div className="pos-shift">
      {!shiftLoaded ? <p className="pos-note">Memuat shift…</p> : !shift ? <section className="card pos-shift-card">
        <h2>Buka kasir</h2><p className="pos-note">Hitung uang yang ada di laci sebelum mulai berjualan. Angka ini dipakai untuk mencocokkan uang saat tutup kasir.</p>
        <label className="pos-field">Uang awal di laci (Rp)<input className="pos-input" type="number" min="0" value={opening} onChange={(e) => setOpening(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && opening !== "" && !busy) void openShift(); }} /></label>
        <button className="primary-btn pos-pay" disabled={busy || opening === "" || Number(opening) < 0} onClick={() => void openShift()}>{busy ? "Membuka…" : "Buka kasir"}</button>
      </section> : <section className="card pos-shift-card">
        <div className="pos-shift-head"><div><h2>Shift berjalan</h2><p className="pos-note">Dibuka {when(shift.openedAt)} oleh {shift.cashierName}</p></div><span className="pos-live">Terbuka</span></div>
        <div className="pos-sum">
          <div><span>Uang awal</span><strong>{money(shift.openingCash)}</strong></div>
          <div><span>Penjualan tunai</span><strong>{money(shift.cashSales)}</strong></div>
          <div><span>Pengembalian tunai</span><strong>−{money(shift.cashRefunds)}</strong></div>
          <div className="hl"><span>Uang seharusnya di laci</span><strong>{money(shift.expectedCash)}</strong></div>
        </div>
        <p className="pos-note">{shift.saleCount} transaksi · Transfer/QRIS {money(shift.otherSales)} (tidak masuk laci){shift.voidedCount > 0 ? ` · ${shift.voidedCount} dibatalkan` : ""}</p>
        {!closing ? <button className="primary-btn pos-pay" onClick={() => setClosing(true)}>Tutup kasir</button> : <div className="pos-close">
          <label className="pos-field">Hasil hitung uang di laci (Rp)<input className="pos-input" type="number" min="0" autoFocus value={counted} onChange={(e) => setCounted(e.target.value)} /></label>
          {diff !== null && <div className={`pos-diff ${diffTone}`}>{diff === 0 ? "Uang cocok, tidak ada selisih." : diff > 0 ? `Lebih ${money(diff)}` : `Kurang ${money(-diff)}`}</div>}
          <label className="pos-field">Catatan {diff !== null && diff !== 0 ? "(wajib, jelaskan selisihnya)" : "(opsional)"}<input className="pos-input" maxLength={255} value={shiftNote} onChange={(e) => setShiftNote(e.target.value)} /></label>
          <div className="modal-actions"><button className="secondary-btn" onClick={() => setClosing(false)}>Kembali</button><button className="primary-btn" disabled={busy || counted === "" || (diff !== null && diff !== 0 && shiftNote.trim().length < 3)} onClick={() => void closeShift()}>{busy ? "Menutup…" : "Simpan & tutup kasir"}</button></div>
        </div>}
      </section>}
      <section className="card full-table-card"><div className="card-heading"><div><h2>Riwayat shift</h2><p>{canManage ? "Semua kasir" : "Shift Anda"}</p></div></div><div className="table-scroll"><table><thead><tr><th>Kasir</th><th>Dibuka</th><th>Ditutup</th><th>Seharusnya</th><th>Dihitung</th><th>Selisih</th><th>Catatan</th></tr></thead><tbody>
        {shiftHistory.map((h) => <tr key={h.id}><td>{h.cashierName}</td><td>{when(h.openedAt)}</td><td>{h.closedAt ? when(h.closedAt) : "—"}</td><td>{money(h.expectedCash)}</td><td>{h.countedCash === null ? "—" : money(h.countedCash)}</td>
          <td className={h.difference ? "pos-neg" : ""}>{h.difference === null ? "—" : h.difference === 0 ? "Cocok" : `${h.difference > 0 ? "+" : "−"}${money(Math.abs(h.difference))}`}</td><td>{h.note || "—"}</td></tr>)}
      </tbody></table></div>{shiftHistory.length === 0 && <p className="pos-note">Belum ada shift yang ditutup.</p>}</section>
    </div>}

    {receipt && <Portal><div className="modal-backdrop pos-print"><section className="product-modal pos-receipt-box" role="dialog" aria-modal="true" aria-label="Struk">
      <div className="pos-receipt">
        <h3>SR12 Distributor</h3><p>{receipt.receiptNo}<br />{when(receipt.createdAt)}<br />Kasir: {receipt.cashierName}</p>
        {receipt.voidedAt && <p><b>DIBATALKAN</b></p>}
        {receipt.items.map((i) => <div key={i.id}><span>{i.name}<br />{i.quantity} × {money(i.price)}</span><span>{money(i.quantity * i.price)}</span></div>)}
        <hr />
        {receipt.discount > 0 && <div><span>Diskon</span><span>−{money(receipt.discount)}</span></div>}
        <div><b>Total</b><b>{money(receipt.total)}</b></div>
        <div><span>Bayar ({receipt.method})</span><span>{money(receipt.paid)}</span></div>
        <div><span>Kembalian</span><span>{money(receipt.paid - receipt.total)}</span></div>
        <p>Terima kasih</p>
      </div>
      <div className="modal-actions"><button className="secondary-btn" onClick={() => setReceipt(null)}>Tutup</button><button className="primary-btn" onClick={() => window.print()}>Cetak / simpan PDF</button></div>
    </section></div></Portal>}

    {retSale && <Portal><div className="modal-backdrop"><section className="product-modal pos-return-box" role="dialog" aria-modal="true" aria-label="Retur">
      <h2>Retur {retSale.receiptNo}</h2><p className="pos-note">Pilih barang yang dikembalikan pelanggan. Barang layak jual masuk lagi ke stok; barang rusak tidak.</p>
      {retSale.items.map((i) => { const max = left(retSale, i.id, i.quantity); const n = retQty[i.id] ?? 0; return <div className="pos-ret-line" key={i.id}>
        <div><strong>{i.name}</strong><small>{money(i.price)} · dibeli {i.quantity}, sisa bisa diretur {max}</small></div>
        {max > 0 ? <div className="pos-ret-ctl">
          <input type="number" min="0" max={max} value={n} aria-label={`Jumlah retur ${i.name}`} onChange={(e) => { setRetQty({ ...retQty, [i.id]: Math.min(max, Math.max(0, Math.floor(Number(e.target.value)) || 0)) }); retRef.current = newRef(); }} />
          <select value={retCond[i.id] ?? "LAYAK"} disabled={n === 0} aria-label={`Kondisi ${i.name}`} onChange={(e) => { setRetCond({ ...retCond, [i.id]: e.target.value as Condition }); retRef.current = newRef(); }}><option value="LAYAK">Layak jual</option><option value="RUSAK">Rusak</option></select>
        </div> : <small>Sudah diretur semua</small>}
      </div>; })}
      <label className="pos-field">Cara uang dikembalikan<div className="seg">{(["Tunai", "Transfer", "QRIS"] as Method[]).map((m) => <button key={m} type="button" className={retMethod === m ? "on" : ""} onClick={() => { setRetMethod(m); retRef.current = newRef(); }}>{m}</button>)}</div></label>
      <label className="pos-field">Alasan retur<input className="pos-input" value={retReason} maxLength={255} onChange={(e) => { setRetReason(e.target.value); retRef.current = newRef(); }} placeholder="Contoh: kemasan bocor, salah ukuran" /></label>
      <div className="pos-total"><span>Uang dikembalikan</span><strong>{money(retRefund)}</strong></div>
      {retSale.discount > 0 && <p className="pos-note">Diskon transaksi asal sudah dihitung proporsional.</p>}
      <div className="modal-actions"><button className="secondary-btn" onClick={() => setRetSale(null)}>Kembali</button><button className="primary-btn" disabled={busy || retLines.length === 0 || retReason.trim().length < 3} onClick={() => void doReturn()}>{busy ? "Menyimpan…" : "Simpan retur"}</button></div>
    </section></div></Portal>}

    {voiding && <Portal><div className="modal-backdrop"><section className="product-modal" role="dialog" aria-modal="true">
      <h2>Batalkan {voiding.receiptNo}?</h2><p>Stok barang akan dikembalikan. Uang pelanggan {money(voiding.total)} perlu dikembalikan.</p>
      <label className="pos-field">Alasan<input className="pos-input" value={reason} maxLength={255} onChange={(e) => setReason(e.target.value)} /></label>
      <div className="modal-actions"><button className="secondary-btn" onClick={() => setVoiding(null)}>Kembali</button><button className="danger-btn" disabled={busy || reason.trim().length < 3} onClick={() => void doVoid()}>Batalkan transaksi</button></div>
    </section></div></Portal>}
  </>;
}
