"use client";

/**
 * Kotak pesan notifikasi di header: ikon lonceng + badge belum dibaca + panel daftar.
 * Data diambil dari /api/notifications (polling tiap 15 detik saat tab terlihat).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { canView, type Role, type View } from "../lib/permissions";

type Item = { id: string; type: string; title: string; body: string; createdAt: string; read: boolean };
type Filter = "all" | "stock" | "login";
type Settings = { loginAlert: boolean; stockChange: boolean } & Record<string, unknown>;

const POLL_MS = 15_000;

const bellIcon = <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>;
const boxIcon = <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" /><path d="m3 8 9 5 9-5M12 13v8" /></svg>;
const userIcon = <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>;
const warnIcon = <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3 2 20h20L12 3Z" /><path d="M12 10v4M12 17.5v.01" /></svg>;
const gearIcon = <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></svg>;

function ago(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return "baru saja";
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} mnt lalu`;
  if (s < 86400) return `${Math.round(s / 3600)} jam lalu`;
  if (s < 86400 * 7) return `${Math.round(s / 86400)} hari lalu`;
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short" }).format(new Date(iso));
}

const backIcon = <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>;

const KIND_LABEL: Record<string, string> = { STOCK_CHANGE: "Perubahan stok", LOGIN: "Login pengguna", LOW_STOCK: "Stok menipis", SYNC_FAILED: "Sinkron gagal" };
const fullDate = (iso: string) => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "long", timeStyle: "short" }).format(new Date(iso)).replace(/\./g, ":") + " WIB";

/** Pesan = ringkasan, lalu (setelah baris kosong) baris "Label | nilai". Pesan lama tanpa format ini tampil apa adanya. */
function parseBody(body: string) {
  const [summary, ...rest] = body.split("\n\n");
  const rows = rest.join("\n\n").split("\n").map((l) => l.split(" | ")).filter((p) => p.length >= 2).map((p) => [p[0], p.slice(1).join(" | ")] as [string, string]);
  return { summary, rows };
}

const kindOf = (type: string) => (type === "STOCK_CHANGE" || type === "LOW_STOCK" ? "stock" : type === "LOGIN" ? "login" : "other");

export default function NotificationBell({ role, onOpenView, onNew }: { role: Role; onOpenView: (v: View, sku?: string) => void; onNew?: (n: { title: string; body: string; count: number }) => void }) {
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [loaded, setLoaded] = useState(false);
  const [ring, setRing] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null); // pesan yang sedang dibuka (tampilan detail)
  const openIdRef = useRef<string | null>(null);
  openIdRef.current = openId;
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const seen = useRef<Set<string> | null>(null); // id yang sudah pernah dilihat; null = belum muat pertama kali
  const onNewRef = useRef(onNew);
  onNewRef.current = onNew;

  const canSeeLogin = role === "OWNER" || role === "ADMIN";

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const d = (await res.json()) as { ok: boolean; items?: Item[]; unread?: number };
      if (!d.ok || !d.items) return;
      setItems(d.items);
      setUnread(d.unread ?? 0);
      setNow(Date.now());
      setLoaded(true);
      if (seen.current === null) { seen.current = new Set(d.items.map((i) => i.id)); return; }
      const fresh = d.items.filter((i) => !i.read && !seen.current!.has(i.id));
      d.items.forEach((i) => seen.current!.add(i.id));
      if (fresh.length) {
        setRing(true);
        window.setTimeout(() => setRing(false), 1200);
        onNewRef.current?.({ title: fresh[0].title, body: fresh[0].body, count: fresh.length });
      }
    } catch { /* jaringan putus: coba lagi di putaran berikutnya */ }
  }, []);

  // Muat pertama + polling (hanya saat tab terlihat) + segarkan saat tab kembali aktif.
  useEffect(() => {
    void load();
    const tick = () => { if (document.visibilityState === "visible") void load(); };
    const timer = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", tick); window.removeEventListener("focus", tick); };
  }, [load]);

  // Posisi panel di desktop (menempel di bawah lonceng).
  const place = useCallback(() => {
    const r = btnRef.current?.getBoundingClientRect();
    if (r) setPos({ top: r.bottom + 10, right: Math.max(12, window.innerWidth - r.right) });
  }, []);
  useEffect(() => {
    if (!open) return;
    place();
    void load();
    const onKey = (e: KeyboardEvent) => { if (e.key !== "Escape") return; if (openIdRef.current) { setOpenId(null); return; } setOpen(false); btnRef.current?.focus(); };
    const onDown = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      setOpen(false);
    };
    window.addEventListener("resize", place);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => { window.removeEventListener("resize", place); document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); document.removeEventListener("touchstart", onDown); };
  }, [open, place, load]);

  async function markRead(ids: string[] | "all") {
    setItems((cur) => cur.map((i) => (ids === "all" || ids.includes(i.id) ? { ...i, read: true } : i)));
    setUnread((u) => (ids === "all" ? 0 : Math.max(0, u - items.filter((i) => ids.includes(i.id) && !i.read).length)));
    try { await fetch("/api/notifications/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ids === "all" ? { all: true } : { ids }) }); } catch { void load(); }
  }

  async function clearAll() {
    setItems([]); setUnread(0);
    try { await fetch("/api/notifications", { method: "DELETE" }); } catch { void load(); }
  }

  // Klik pesan = buka isinya (seperti inbox email); pindah halaman lewat tombol di bawah pesan.
  function readItem(i: Item) {
    if (!i.read) void markRead([i.id]);
    setOpenId(i.id);
  }

  useEffect(() => { if (!open) setOpenId(null); }, [open]);

  function actionFor(i: Item, rows: [string, string][]): { label: string; view: View; sku?: string } | null {
    const sku = rows.find(([k]) => k === "SKU")?.[1];
    const a = i.type === "STOCK_CHANGE" ? { label: "Cek riwayat", view: "history" as View, sku }
      : i.type === "LOW_STOCK" ? { label: "Lihat produk", view: "products" as View }
      : i.type === "LOGIN" ? { label: "Lihat pengguna", view: "users" as View }
      : i.type === "SYNC_FAILED" ? { label: "Buka sinkronisasi", view: "sync" as View } : null;
    return a && canView(role, a.view) ? a : null;
  }

  async function toggleSettings() {
    const next = !showSettings;
    setShowSettings(next);
    if (next && !settings) {
      try { const res = await fetch("/api/notifications/settings", { cache: "no-store" }); if (res.ok) setSettings((await res.json()) as Settings); } catch { /* biarkan kosong */ }
    }
  }

  async function saveSetting(key: "loginAlert" | "stockChange", value: boolean) {
    if (!settings) return;
    const prev = settings;
    const next = { ...settings, [key]: value };
    setSettings(next);
    try {
      const res = await fetch("/api/notifications/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) });
      if (!res.ok) setSettings(prev);
    } catch { setSettings(prev); }
  }

  const sel = openId ? items.find((i) => i.id === openId) ?? null : null;
  const shown = items.filter((i) => filter === "all" || kindOf(i.type) === filter);
  const iconOf = (t: string) => (t === "LOGIN" ? userIcon : t === "STOCK_CHANGE" ? boxIcon : t === "LOW_STOCK" || t === "SYNC_FAILED" ? warnIcon : bellIcon);
  const badge = unread > 99 ? "99+" : String(unread);
  const filters: { id: Filter; label: string }[] = [{ id: "all", label: "Semua" }, { id: "stock", label: "Stok" }, ...(canSeeLogin ? [{ id: "login" as Filter, label: "Login" }] : [])];

  return (
    <div className="nb-wrap">
      <button ref={btnRef} type="button" className={`nb-btn ${ring ? "ring" : ""} ${open ? "is-open" : ""}`} onClick={() => setOpen((o) => !o)} aria-label={unread ? `Notifikasi, ${unread} belum dibaca` : "Notifikasi"} aria-haspopup="dialog" aria-expanded={open} title="Notifikasi">
        {bellIcon}
        {unread > 0 && <span className="nb-badge" aria-hidden="true">{badge}</span>}
      </button>

      {open && createPortal(
        <>
          <div className="nb-backdrop" onClick={() => setOpen(false)} />
          <div ref={panelRef} className="nb-panel" role="dialog" aria-label="Kotak pesan notifikasi" style={pos ? { top: pos.top, right: pos.right } : undefined}>
            {sel ? (() => {
              const { summary, rows } = parseBody(sel.body);
              const action = actionFor(sel, rows);
              return (
                <div className="nb-detail">
                  <div className="nb-dbar"><button type="button" className="nb-back" onClick={() => setOpenId(null)}>{backIcon}<span>Kotak masuk</span></button></div>
                  <div className="nb-dbody">
                    <span className={`nb-chip k-${kindOf(sel.type)}`}>{KIND_LABEL[sel.type] ?? "Notifikasi"}</span>
                    <h3>{sel.title}</h3>
                    <div className="nb-meta"><span className={`nb-ico k-${kindOf(sel.type)}`}>{iconOf(sel.type)}</span><div><strong>Sistem Gudang SR12</strong><span>{fullDate(sel.createdAt)}</span></div></div>
                    <p className="nb-summary">{summary}</p>
                    {rows.length > 0 && <dl className="nb-rows">{rows.map(([k, v], n) => <div key={`${n}-${k}`}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
                  </div>
                  {action && <div className="nb-dfoot"><button type="button" className="nb-cta" onClick={() => { onOpenView(action.view, action.sku); setOpen(false); }}>{action.label} <span aria-hidden="true">→</span></button></div>}
                </div>
              );
            })() : <>
            <div className="nb-head">
              <div><strong>Kotak masuk</strong><span>{unread ? `${unread} belum dibaca` : "Semua sudah dibaca"}</span></div>
              <button type="button" className={`nb-icon-btn ${showSettings ? "on" : ""}`} onClick={toggleSettings} aria-label="Pengaturan notifikasi" aria-pressed={showSettings} title="Pengaturan notifikasi">{gearIcon}</button>
            </div>

            {showSettings && (
              <div className="nb-settings">
                {!settings ? <p className="nb-muted">Memuat pengaturan…</p> : <>
                  <label><span>Perubahan stok<small>Barang keluar, koreksi, impor, sinkron Sheet</small></span><input type="checkbox" checked={settings.stockChange !== false} onChange={(e) => void saveSetting("stockChange", e.target.checked)} /></label>
                  {canSeeLogin && <label><span>Login admin &amp; staf<small>Kabari saat mereka masuk ke web</small></span><input type="checkbox" checked={settings.loginAlert !== false} onChange={(e) => void saveSetting("loginAlert", e.target.checked)} /></label>}
                </>}
              </div>
            )}

            <div className="nb-tabs" role="tablist">
              {filters.map((f) => <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} className={filter === f.id ? "on" : ""} onClick={() => setFilter(f.id)}>{f.label}</button>)}
              <span className="nb-spacer" />
              <button type="button" className="nb-link" disabled={!unread} onClick={() => void markRead("all")}>Tandai dibaca</button>
            </div>

            <ul className="nb-list">
              {!loaded && <li className="nb-empty">Memuat…</li>}
              {loaded && !shown.length && <li className="nb-empty"><span>{bellIcon}</span><strong>Kotak masuk kosong</strong><p>Perubahan stok{canSeeLogin ? " dan login staf" : ""} akan muncul di sini.</p></li>}
              {shown.map((i) => (
                <li key={i.id}>
                  <button type="button" className={`nb-item k-${kindOf(i.type)} ${i.read ? "" : "unread"}`} onClick={() => readItem(i)}>
                    <span className="nb-ico">{iconOf(i.type)}</span>
                    <span className="nb-txt">
                      <span className="nb-row1"><em>{KIND_LABEL[i.type] ?? "Notifikasi"}</em><time dateTime={i.createdAt}>{ago(i.createdAt, now)}</time></span>
                      <strong>{i.title}</strong>
                      <span className="nb-prev">{parseBody(i.body).summary}</span>
                    </span>
                    {!i.read && <i className="nb-dot" aria-label="Belum dibaca" />}
                  </button>
                </li>
              ))}
            </ul>

            {items.length > 0 && <div className="nb-foot"><button type="button" className="nb-link danger" onClick={() => void clearAll()}>Hapus semua</button></div>}
            </>}
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}
