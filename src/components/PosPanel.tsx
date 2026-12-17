"use client";

import { useEffect, useRef, useState } from "react";
import type { ProductDTO } from "../lib/products";

export type SaleDTO = {
  id: string; receiptNo: string; method: string; subtotal: number; discount: number; total: number; paid: number;
  cashierName: string; createdAt: string; voidedAt: string | null; voidReason: string;
  items: { id: string; name: string; quantity: number; price: number }[];
};
type Method = "Tunai" | "Transfer" | "QRIS";

const money = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
const when = (s: string) => new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(s));
const newRef = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export default function PosPanel({ products, canManage, onProducts, onToast }: { products: ProductDTO[]; canManage: boolean; onProducts: (p: ProductDTO[]) => void; onToast: (m: string) => void }) {
  const [tab, setTab] = useState<"sell" | "history">("sell");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [method, setMethod] = useState<Method>("Tunai");
  const [paid, setPaid] = useState("");
  const [discount, setDiscount] = useState("");
  const [received, setReceived] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sales, setSales] = useState<SaleDTO[]>([]);
  const [receipt, setReceipt] = useState<SaleDTO | null>(null);
  const [voiding, setVoiding] = useState<SaleDTO | null>(null);
  const [reason, setReason] = useState("");
  const ref = useRef(newRef());

  async function load() {
    try {
      const data = await (await fetch("/api/pos", { cache: "no-store" })).json();
      if (!data.ok) throw new Error(data.message);
      setSales(data.sales);
    } catch { onToast("Gagal memuat riwayat transaksi."); }
  }
  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const free = (p: ProductDTO) => Math.max(0, p.stock - p.reserved);
  const q = query.trim().toLowerCase();
  const matches = products.filter((p) => !q || `${p.sku} ${p.name}`.toLowerCase().includes(q));
  const lines = Object.entries(cart).flatMap(([id, n]) => { const p = products.find((x) => x.id === id); return p ? [{ p, n }] : []; });
  const subtotal = lines.reduce((t, l) => t + l.p.price * l.n, 0);
  const cut = canManage ? Math.min(Number(discount) || 0, subtotal) : 0;
  const total = subtotal - cut;
  const change = (Number(paid) || 0) - total;
  const ready = lines.length > 0 && (method === "Tunai" ? change >= 0 : received);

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
    const sale = await send("/api/pos", "POST", { clientRef: ref.current, method, discount: cut, paid: method === "Tunai" ? Number(paid) : total, items: lines.map((l) => ({ productId: l.p.id, quantity: l.n })) });
    if (!sale) return;
    setReceipt(sale); setCart({}); setPaid(""); setDiscount(""); setReceived(false); ref.current = newRef();
  }
  async function doVoid() {
    if (!voiding) return;
    if (await send(`/api/pos/${voiding.id}`, "PATCH", { reason })) { setVoiding(null); setReason(""); onToast("Transaksi dibatalkan, stok dikembalikan."); }
  }

  return <>
    <div className="page-heading"><div><h1>Kasir</h1><p>Pilih barang, terima pembayaran, cetak struk.</p></div></div>
    <div className="seg pos-tabs">
      <button className={tab === "sell" ? "on" : ""} onClick={() => setTab("sell")}>Transaksi baru</button>
      <button className={tab === "history" ? "on" : ""} onClick={() => setTab("history")}>Riwayat transaksi</button>
    </div>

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
        {canManage && <label className="pos-field">Diskon (Rp)<input className="pos-input" type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} /></label>}
        <div className="pos-total"><span>Total</span><strong>{money(total)}</strong></div>
        <div className="seg">{(["Tunai", "Transfer", "QRIS"] as Method[]).map((m) => <button key={m} className={method === m ? "on" : ""} onClick={() => { setMethod(m); setReceived(false); }}>{m}</button>)}</div>
        {method === "Tunai" ? <>
          <label className="pos-field">Uang diterima (Rp)<input className="pos-input" type="number" min="0" value={paid} onChange={(e) => setPaid(e.target.value)} /></label>
          <div className="pos-change"><button className="secondary-btn" onClick={() => setPaid(String(total))}>Uang pas</button><span>{paid && (change >= 0 ? `Kembalian ${money(change)}` : `Kurang ${money(-change)}`)}</span></div>
        </> : <label className="pos-check"><input type="checkbox" checked={received} onChange={(e) => setReceived(e.target.checked)} /> Pembayaran {method} sudah saya cek dan diterima</label>}
        <button className="primary-btn pos-pay" disabled={!ready || busy} onClick={() => void pay()}>{busy ? "Menyimpan…" : "Bayar & simpan"}</button>
      </section>
    </div> : <section className="card full-table-card"><div className="table-scroll"><table><thead><tr><th>No. struk</th><th>Waktu</th><th>Kasir</th><th>Metode</th><th>Total</th><th>Status</th><th /></tr></thead><tbody>
      {sales.map((s) => <tr key={s.id}><td>{s.receiptNo}</td><td>{when(s.createdAt)}</td><td>{s.cashierName}</td><td>{s.method}</td><td>{money(s.total)}</td><td title={s.voidReason ?? ""}>{s.voidedAt ? `Dibatalkan: ${s.voidReason}` : "Lunas"}</td>
        <td><button className="secondary-btn" onClick={() => setReceipt(s)}>Struk</button> {canManage && !s.voidedAt && <button className="danger-btn" onClick={() => { setVoiding(s); setReason(""); }}>Batalkan</button>}</td></tr>)}
    </tbody></table></div>{sales.length === 0 && <p className="pos-note">Belum ada transaksi.</p>}</section>}

    {receipt && <div className="modal-backdrop pos-print"><section className="product-modal pos-receipt-box" role="dialog" aria-modal="true" aria-label="Struk">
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
    </section></div>}

    {voiding && <div className="modal-backdrop"><section className="product-modal" role="dialog" aria-modal="true">
      <h2>Batalkan {voiding.receiptNo}?</h2><p>Stok barang akan dikembalikan. Uang pelanggan {money(voiding.total)} perlu dikembalikan.</p>
      <label className="pos-field">Alasan<input className="pos-input" value={reason} maxLength={255} onChange={(e) => setReason(e.target.value)} /></label>
      <div className="modal-actions"><button className="secondary-btn" onClick={() => setVoiding(null)}>Kembali</button><button className="danger-btn" disabled={busy || reason.trim().length < 3} onClick={() => void doVoid()}>Batalkan transaksi</button></div>
    </section></div>}
  </>;
}
