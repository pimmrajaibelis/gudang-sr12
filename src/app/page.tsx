"use client";

import { ChangeEvent, CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import Mascot, { SkinContext, SKINS, DEFAULT_SKIN } from "../components/Mascot";
import ProfileAvatar, { AVATARS } from "../components/MascotAvatar";
import { MotionConfig } from "framer-motion";
import UsersPanel from "../components/UsersPanel";
import StreakFlame from "../components/StreakFlame";
import VineHang from "../components/VineHang";
import BrandLogo from "../components/BrandLogo";
import { HangDecor, hasOwnDecor, isSeasonal, SeasonBackdrop } from "../components/ThemeDecor";
import FinancePanel from "../components/FinancePanel";
import PosPanel from "../components/PosPanel";
import StockHistoryPanel from "../components/StockHistoryPanel";
import NotificationBell from "../components/NotificationBell";
import { type MovementDTO, MOVEMENT_LABEL } from "../lib/stock-movements";
import { can, canView, homeView, ROLE_META, type Permission, type Role, type View } from "../lib/permissions";

type Product = { id: string; sku: string; name: string; category: string; stock: number; reserved: number; price: number; location: string; updatedAt: string };
type Profile = { name: string; role: string; color: string; email: string; avatar: string; photo: string };
const DEFAULT_PROFILE: Profile = { name: "", role: "Admin Gudang", color: "#f6c9a8", email: "", avatar: "paket", photo: "" };
type Prefs = { anim: boolean; deco: boolean; toast: boolean; lowAlert: boolean; mascot: boolean; startView: string; skin: string };
const DEFAULT_PREFS: Prefs = { anim: true, deco: true, toast: true, lowAlert: true, mascot: true, startView: "dashboard", skin: "paket" };
type OutgoingInvoice = { id: string; invoiceNo: string; productId: string; sku: string; name: string; quantity: number; price: number; receiver: string; createdAt: string; };
type ApiConfig = { name: string; baseUrl: string; productsPath: string; apiKey: string; authHeader: string; authPrefix: string; mode: "pull" | "push"; };

const SHEET_URL = "https://docs.google.com/spreadsheets/d/1ewYoFC1TDbDk9aXbdLUaMV23-HBveG8F/edit?gid=1996480351";
const fmt = (value: number) => new Intl.NumberFormat("id-ID").format(value);
const money = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
const dateFmt = (value: string) => new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
const escapeCsv = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;

const PALETTES = [
  { id: "kardus", deco: "Sulur daun", label: "Kardus Lembut", blurb: "Krem & sage", chips: ["#fbf5ea", "#cfe8dc", "#f6c9a8", "#527a62"], special: false },
  { id: "samudra", deco: "Kelp & gelembung", label: "Samudra", blurb: "Biru tenang", chips: ["#f1f6fb", "#cfe3f2", "#f6d8aa", "#3f6fa0"], special: false },
  { id: "lavender", deco: "Bunga lavender", label: "Lavender", blurb: "Ungu lembut", chips: ["#f8f4fc", "#e3d9f3", "#f6cadb", "#7a62a8"], special: false },
  { id: "sakura", deco: "Sakura & kelopak", label: "Sakura", blurb: "Pink manis", chips: ["#fdf4f5", "#f9d6df", "#fbd9c4", "#c0587a"], special: false },
  { id: "senja", deco: "Lampion & bendera", label: "Senja", blurb: "Oranye hangat", chips: ["#fcf3e6", "#f7dcb8", "#f4b896", "#c4743a"], special: false },
  { id: "halloween", deco: "Rantai, darah & topeng killer", label: "🎃 Halloween", blurb: "Horor berdarah lembut", chips: ["#f3ece6", "#ecd0cb", "#f0a560", "#9b2a2f"], special: true },
  { id: "christmas", deco: "Lampu, garland, salju & lonceng", label: "🎄 Christmas", blurb: "Merah, hijau & emas", chips: ["#fbf6f0", "#d3e8d8", "#f4cf8a", "#b8312f"], special: true },
  { id: "lebaran", deco: "Tali arabesque, lentera, pennant & ketupat", label: "🌙 Ramadan / Lebaran / Eid", blurb: "Zamrud & emas", chips: ["#f8f4e8", "#cfe9dc", "#f1d48a", "#1f7a5a"], special: true },
  { id: "valentine", deco: "Pita, hati melayang, mawar & balon", label: "❤️ Valentine", blurb: "Merah delima & rose", chips: ["#fff2f3", "#ffd6de", "#f6b8a8", "#c8203f"], special: true },
  { id: "easter", deco: "Segera hadir", label: "🐰 Easter", blurb: "Pastel ceria", chips: ["#fbf9ee", "#cfeedd", "#ffe08a", "#7c6bc4"], special: true },
  { id: "thanksgiving", deco: "Segera hadir", label: "🦃 Thanksgiving", blurb: "Warna musim gugur", chips: ["#f8f0e2", "#e3dcb0", "#e6b24a", "#8c4a2b"], special: true }
];

function PaletteGrid({ list, current, onPick }: { list: typeof PALETTES; current: string; onPick: (id: string) => void }) {
  return <div className="palette-grid">{list.map((k) => <button key={k.id} type="button" className={`palette-opt ${current === k.id ? "on" : ""}`} onClick={() => onPick(k.id)}><span className="palette-chips">{k.chips.map((c) => <i key={c} style={{ background: c }} />)}</span><strong>{k.label}</strong><small>{k.id === "kardus" ? "Bawaan" : k.blurb}</small><small>Hiasan: {k.deco}</small></button>)}</div>;
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [dataReady, setDataReady] = useState(false);
  const [view, setView] = useState<View>("dashboard");
  const [sheet, setSheet] = useState<{ busy: boolean; at: string; ok: boolean | null; msg: string; writable?: boolean }>({ busy: false, at: "", ok: null, msg: "" });
  const [me, setMe] = useState<{ id: string; email: string; name: string | null; role: Role } | null>(null);
  const role: Role = me?.role ?? "STAFF";
  const roleLabel = ROLE_META[role].label;
  const allow = (p: Permission) => can(role, p);
  const [pw, setPw] = useState({ current: "", next: "", again: "" });
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error("unauth"); return r.json(); })
      .then((d: { user: { id: string; email: string; name: string | null; role: Role } }) => { setMe(d.user); })
      .catch(() => { window.location.href = "/login"; });
  }, []);
  useEffect(() => { if (me && !canView(me.role, view)) setView(homeView(me.role)); }, [me, view]);
  async function logout() { try { await fetch("/api/auth/logout", { method: "POST" }); } finally { window.location.href = "/login"; } }
  async function changePassword() {
    if (pw.next !== pw.again) { setToast("Konfirmasi password baru tidak sama."); return; }
    const res = await fetch("/api/auth/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ current: pw.current, next: pw.next }) });
    const d = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
    if (!res.ok || !d.ok) { setToast(d.message || "Gagal mengganti password."); return; }
    setPw({ current: "", next: "", again: "" }); setToast("Password berhasil diganti.");
  }
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => { setHour(new Date().getHours()); }, []);
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [profileDraft, setProfileDraft] = useState<Profile>(DEFAULT_PROFILE);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [pTab, setPTab] = useState("info");
  const [profileModal, setProfileModal] = useState(false);
  const [gq, setGq] = useState("");
  const [gOpen, setGOpen] = useState(false);
  const gRef = useRef<HTMLInputElement>(null);
  const gRefM = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const [mSearch, setMSearch] = useState(false);
  const swatchColors = ["#f6c9a8", "#cfe8dc", "#cfe0ee", "#f3d98b", "#e9b8c6"];
  const initialsOf = (n: string) => (n.trim() || "GS").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  // Profil & preferensi disimpan PER AKUN (kunci diberi id user) agar akun baru tidak mewarisi nama/maskot akun lain di browser yang sama.
  const profileKey = (id: string) => `gudangsync-profile-v1:${id}`;
  const prefsKey = (id: string) => `gudangsync-prefs-v1:${id}`;
  const GLOBAL_PREFS_KEY = "gudangsync-prefs-v1"; // pilihan maskot terakhir (dipakai juga oleh halaman login sebelum tahu siapa user-nya)
  const accountName = (u: { name: string | null; email: string }) => (u.name && u.name.trim()) || u.email.split("@")[0];
  const readJson = (k: string): Record<string, unknown> | null => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as Record<string, unknown>) : null; } catch { return null; } };
  // Maskot yang dipilih di halaman login langsung terlihat (sebelum data akun selesai dimuat).
  const [skinReady, setSkinReady] = useState(false);
  useEffect(() => { const g = readJson(GLOBAL_PREFS_KEY); const sk = g && typeof g.skin === "string" ? g.skin : null; if (sk && SKINS.some((k) => k.id === sk)) setPrefs((cur) => ({ ...cur, skin: sk })); setSkinReady(true); }, []);
  useEffect(() => {
    if (!me) return;
    const saved = readJson(profileKey(me.id));
    const legacy = readJson("gudangsync-profile-v1");
    // Profil lama (satu kunci untuk semua akun) hanya dipakai jika emailnya cocok dengan akun ini.
    const legacyMine = !saved && legacy && typeof legacy.email === "string" && legacy.email.trim().toLowerCase() === me.email.toLowerCase() ? legacy : null;
    const base = { ...DEFAULT_PROFILE, ...(saved ?? legacyMine ?? {}) } as Profile;
    setProfile({ ...base, name: (base.name || "").trim() || accountName(me), email: me.email, role: ROLE_META[me.role].label });
    const savedPrefs = readJson(prefsKey(me.id));
    const globalPrefs = readJson(GLOBAL_PREFS_KEY);
    const q = { ...DEFAULT_PREFS, ...(savedPrefs ?? {}) } as Prefs;
    const picked = globalPrefs && typeof globalPrefs.skin === "string" ? globalPrefs.skin : null;
    if (picked && SKINS.some((k) => k.id === picked)) q.skin = picked; // pilihan maskot terakhir (login / Profil) yang dipakai
    else if (!SKINS.some((k) => k.id === q.skin)) q.skin = DEFAULT_SKIN;
    try { localStorage.setItem(GLOBAL_PREFS_KEY, JSON.stringify({ ...(globalPrefs ?? {}), skin: q.skin })); } catch {} // halaman login berikutnya menampilkan maskot yang sama
    setPrefs(q);
    try { localStorage.setItem(prefsKey(me.id), JSON.stringify(q)); } catch {}
    setView(["products", "outgoing", "finance", "pos", "sync"].includes(q.startView) && canView(me.role, q.startView as View) ? (q.startView as View) : homeView(me.role));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.id]);
  useEffect(() => { const d = document.documentElement.dataset; d.calm = prefs.anim ? "off" : "on"; d.deco = prefs.deco ? "on" : "off"; d.toast = prefs.toast ? "on" : "off"; d.mascot = prefs.mascot ? "on" : "off"; }, [prefs]);
  const updatePrefs = (patch: Partial<Prefs>) => setPrefs((cur) => { const n = { ...cur, ...patch }; try { if (me) localStorage.setItem(prefsKey(me.id), JSON.stringify(n)); if (patch.skin) localStorage.setItem(GLOBAL_PREFS_KEY, JSON.stringify({ ...(readJson(GLOBAL_PREFS_KEY) ?? {}), skin: patch.skin })); } catch {} return n; });
  const randomAvatar = () => setProfileDraft((d) => ({ ...d, avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)].id }));
  const onPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
    if (!f.type.startsWith("image/") || f.size > 5_000_000) { setToast("Pilih file gambar di bawah 5 MB."); return; }
    const img = new Image(); const url = URL.createObjectURL(f);
    img.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 160; const x = c.getContext("2d"); const m = Math.min(img.width, img.height); x?.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, 160, 160); setProfileDraft((d) => ({ ...d, avatar: "photo", photo: c.toDataURL("image/jpeg", 0.85) })); URL.revokeObjectURL(url); };
    img.src = url;
  };
  const resetProfile = () => { if (!me) return; try { localStorage.removeItem(profileKey(me.id)); } catch {} const fresh = { ...DEFAULT_PROFILE, name: accountName(me), email: me.email, role: roleLabel }; setProfile(fresh); setProfileDraft(fresh); setToast("Data profil di perangkat ini dihapus."); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) { e.preventDefault(); if (window.matchMedia("(max-width:760px)").matches) setMSearch(true); else gRef.current?.focus(); } };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const edge = () => { const max = nav.scrollWidth - nav.clientWidth; nav.dataset.edge = max <= 2 ? "none" : nav.scrollLeft <= 2 ? "start" : nav.scrollLeft >= max - 2 ? "end" : "mid"; };
    edge();
    nav.addEventListener("scroll", edge, { passive: true });
    window.addEventListener("resize", edge);
    return () => { nav.removeEventListener("scroll", edge); window.removeEventListener("resize", edge); };
  }, [me]);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || !window.matchMedia("(max-width:760px)").matches) return;
    const el = nav.querySelector<HTMLElement>(".nav-item.active");
    if (el) nav.scrollTo({ left: el.offsetLeft - (nav.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [view, me]);
  useEffect(() => {
    if (!mSearch) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (t?.closest(".m-search-panel, .m-results-anchor, .m-search-btn")) return;
      setMSearch(false); setGq(""); gRefM.current?.blur();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [mSearch]);
  const productsRef = useRef(products);
  productsRef.current = products;
  const productsSigRef = useRef("");
  const syncingRef = useRef(false);
  const lastRunRef = useRef(0);
  const pushTimerRef = useRef<number | undefined>(undefined);
  const outBusyRef = useRef(false);
  const [flash, setFlash] = useState<Set<string>>(new Set());
  const AUTO_MS = 15000;
  const JSON_HEADERS = { "Content-Type": "application/json" };
  /** Ambil produk terbaru dari database. Stok yang berubah (oleh pengguna lain atau Google Sheet) berkedip sebentar. */
  async function refreshProducts() {
    const res = await fetch("/api/products", { cache: "no-store" });
    const data = (await res.json()) as { ok: boolean; products?: Product[]; message?: string };
    if (!res.ok || !data.ok || !data.products) throw new Error(data.message || "Gagal memuat produk dari server.");
    const sig = JSON.stringify(data.products);
    if (sig !== productsSigRef.current) {
      const prev = new Map(productsRef.current.map((p) => [p.id, p]));
      const touched = new Set<string>();
      if (prev.size) for (const p of data.products) { const o = prev.get(p.id); if (!o || o.stock !== p.stock) touched.add(p.id); }
      productsSigRef.current = sig;
      setProducts(data.products);
      if (touched.size) { setFlash(touched); window.setTimeout(() => setFlash(new Set()), 4500); }
    }
    setDataReady(true);
  }
  async function refreshInvoices() {
    if (!allow("outgoing:create") && !allow("finance:view")) return;
    const res = await fetch("/api/outgoing", { cache: "no-store" });
    const data = (await res.json()) as { ok: boolean; invoices?: OutgoingInvoice[] };
    if (res.ok && data.ok && data.invoices) setOutgoingInvoices(data.invoices);
  }
  type SyncResult = { ok: boolean; message?: string; fetchedAt: string; writable: boolean; total: number; added: number; changed: number; removed: number; skippedRemovals: number; pushed: number; pushFailed: string[] };
  /** force=true (tombol manual): stok dipaksa sama dengan sheet. Otomatis: hanya stok yang DIUBAH di sheet yang ditimpa. Penggabungan dilakukan di server. */
  async function syncSheet(opts: { silent?: boolean; force?: boolean } = {}) {
    const { silent = false, force = false } = opts;
    if (syncingRef.current) return;
    syncingRef.current = true; lastRunRef.current = Date.now();
    setSheet((c) => ({ ...c, busy: true }));
    let result: SyncResult | null = null;
    let error = "";
    try {
      const res = await fetch("/api/sheet-sync/run", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ mode: "full", force }) });
      const data = (await res.json()) as SyncResult;
      if (!res.ok || !data.ok) throw new Error(data.message || "Gagal membaca Google Sheet.");
      result = data;
    } catch (e) { error = e instanceof Error ? e.message : "Gagal membaca Google Sheet."; }
    // Apa pun hasil sheet-nya, tampilkan data terbaru dari database (termasuk perubahan pengguna lain).
    try { await refreshProducts(); await refreshInvoices(); }
    catch (e) { if (!error) error = e instanceof Error ? e.message : "Gagal memuat data dari server."; setDataReady(true); }
    if (result) {
      const r = result;
      setSheet({ busy: false, at: r.fetchedAt, ok: true, msg: `${r.total} produk dari Google Sheet`, writable: r.writable });
      if (r.pushFailed.length) setToast(`Sebagian stok tidak ditulis ke Sheet: ${r.pushFailed[0]}${r.pushFailed.length > 1 ? ` (+${r.pushFailed.length - 1} lainnya)` : ""}`);
      else if (!silent) setToast(`Stok disinkronkan dari Google Sheet (${r.total} produk).`);
      else if (r.changed || r.added || r.removed) setToast(`Google Sheet diperbarui: ${r.changed} stok berubah${r.added ? `, ${r.added} produk baru` : ""}${r.removed ? `, ${r.removed} produk dihapus` : ""}.`);
      else if (r.pushed) setToast(`${r.pushed} perubahan stok dikirim ke Google Sheet.`);
    } else {
      setSheet((c) => ({ ...c, busy: false, ok: false, msg: error }));
      if (!silent) setToast(error);
    }
    syncingRef.current = false;
  }
  /** Web → Google Sheet (tanpa membaca balik). Dipanggil beberapa saat setelah stok diubah di web. */
  async function pushSheet() {
    try {
      const res = await fetch("/api/sheet-sync/run", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ mode: "push" }) });
      const data = (await res.json()) as SyncResult;
      if (!res.ok || !data.ok) throw new Error(data.message || "Gagal menulis ke Google Sheet.");
      if (data.pushFailed.length) setToast(`Sebagian stok tidak ditulis ke Sheet: ${data.pushFailed[0]}${data.pushFailed.length > 1 ? ` (+${data.pushFailed.length - 1} lainnya)` : ""}`);
      else if (data.pushed) { setSheet((c) => ({ ...c, ok: true, msg: `${data.pushed} stok ditulis ke Google Sheet` })); setToast(`${data.pushed} perubahan stok dikirim ke Google Sheet.`); }
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal menulis ke Google Sheet.");
    }
  }
  /** Setiap stok di web berubah (edit, barang keluar, impor) → tunggu sebentar lalu tulis ke sheet. */
  function schedulePush() {
    window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(() => { void pushSheet(); }, 1500);
  }
  // Setelah login: muat produk & invoice dari database lebih dulu, baru sinkron dengan Google Sheet.
  useEffect(() => {
    if (!me) return;
    void (async () => {
      try { await refreshProducts(); } catch (e) { setDataReady(true); setToast(e instanceof Error ? e.message : "Gagal memuat produk dari server."); }
      try { await refreshInvoices(); } catch { /* riwayat invoice dimuat ulang pada sinkronisasi berikutnya */ }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.id]);
  // Pindahkan data lama dari browser ini (localStorage) ke database — sekali saja per jenis data, aman diulang.
  useEffect(() => {
    if (!me) return;
    const KEY_INV = "gudangsync-legacy-invoices-v1", KEY_PROD = "gudangsync-legacy-products-v1";
    const wantInv = allow("outgoing:create"), wantProd = allow("product:write");
    let doneInv = true, doneProd = true;
    try { doneInv = !wantInv || localStorage.getItem(KEY_INV) === "1"; doneProd = !wantProd || localStorage.getItem(KEY_PROD) === "1"; } catch { return; }
    if (doneInv && doneProd) return;
    void (async () => {
      try {
        const readList = (key: string): Record<string, unknown>[] => { try { const v = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
        const str = (v: unknown) => (typeof v === "string" ? v : "");
        const nonNeg = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);
        const invoices = doneInv ? [] : readList("gudangsync-outgoing-invoices-v1").flatMap((i) => {
          const q = Math.round(nonNeg(i.quantity));
          return str(i.invoiceNo) && str(i.sku) && q >= 1 ? [{ invoiceNo: str(i.invoiceNo), sku: str(i.sku), name: str(i.name), quantity: q, price: nonNeg(i.price), receiver: str(i.receiver), createdAt: str(i.createdAt) }] : [];
        });
        const prods = doneProd ? [] : readList("gudangsync-products-v2").flatMap((p) => str(p.sku) ? [{ sku: str(p.sku), price: nonNeg(p.price), location: str(p.location), reserved: Math.round(nonNeg(p.reserved)) }] : []);
        if (invoices.length || prods.length) {
          const res = await fetch("/api/legacy-import", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ invoices, products: prods }) });
          const data = (await res.json()) as { ok: boolean; invoicesCreated?: number; productsFilled?: number };
          if (!res.ok || !data.ok) return; // coba lagi pada kunjungan berikutnya
          if (data.invoicesCreated) setToast(`${data.invoicesCreated} invoice lama dipindahkan ke database.`);
          await refreshProducts().catch(() => {}); await refreshInvoices().catch(() => {});
        }
        if (wantInv) localStorage.setItem(KEY_INV, "1");
        if (wantProd) localStorage.setItem(KEY_PROD, "1");
      } catch { /* dicoba lagi pada kunjungan berikutnya */ }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.id]);
  // Sinkron saat masuk, lalu cek otomatis tiap 15 detik (hanya saat tab terlihat) dan saat tab kembali dibuka.
  useEffect(() => {
    if (!me) return;
    void syncSheet({ silent: true });
    const tick = () => { if (document.visibilityState === "visible" && Date.now() - lastRunRef.current > 5000) void syncSheet({ silent: true }); };
    const id = window.setInterval(tick, AUTO_MS);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    window.addEventListener("online", tick);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", tick); window.removeEventListener("focus", tick); window.removeEventListener("online", tick); window.clearTimeout(pushTimerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.id]);
  const gResults = gq.trim() ? products.filter((p) => [p.name, p.sku, p.category].join(" ").toLowerCase().includes(gq.trim().toLowerCase())).slice(0, 6) : [];
  const openProfile = () => { setProfileDraft(profile); setProfileModal(true); };
  const saveProfile = () => { if (!me) return; const np = { ...profileDraft, name: profileDraft.name.trim() || accountName(me), email: me.email, role: roleLabel }; setProfile(np); try { localStorage.setItem(profileKey(me.id), JSON.stringify(np)); } catch {} setProfileModal(false); setToast("Profil diperbarui."); };
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [palette, setPalette] = useState<string>("kardus");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [threshold, setThreshold] = useState(15);
  const [toast, setToast] = useState("");
  const [apiConfig, setApiConfig] = useState<ApiConfig>({ name: "API Gudang Saya", baseUrl: "", productsPath: "/products", apiKey: "", authHeader: "Authorization", authPrefix: "Bearer ", mode: "pull" });
  const [apiBusy, setApiBusy] = useState(false);
  const [apiStatus, setApiStatus] = useState("");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [stockReason, setStockReason] = useState("");
  const [historySku, setHistorySku] = useState("");
  const [form, setForm] = useState({ sku: "", name: "", category: "Umum", stock: "0", reserved: "0", price: "0", location: "Gudang utama" });
  const [outgoingInvoices, setOutgoingInvoices] = useState<OutgoingInvoice[]>([]);
  const [outgoingForm, setOutgoingForm] = useState({ productId: "", q: "", quantity: "", receiver: "" });
  const [outOpen, setOutOpen] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<OutgoingInvoice | null>(null);
  const todayStr = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const EMPTY_IN = { productId: "", q: "", quantity: "", date: "", location: "", factory: "", reason: "NEW" as "NEW" | "RETURN", note: "" };
  const [inForm, setInForm] = useState(EMPTY_IN);
  const [inOpen, setInOpen] = useState(false);
  const [inBusy, setInBusy] = useState(false);
  const [inHistory, setInHistory] = useState<MovementDTO[]>([]);
  const QUICK_QTY = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const inProduct = products.find((p) => p.id === inForm.productId);
  const inMatches = inForm.q.trim() ? products.filter((p) => `${p.name} ${p.sku}`.toLowerCase().includes(inForm.q.trim().toLowerCase())).slice(0, 8) : [];
  const inQty = Math.max(0, Math.floor(Number(inForm.quantity) || 0));
  const pickIncoming = (p: Product) => { setInForm((f) => ({ ...f, productId: p.id, q: p.name, location: p.location })); setInOpen(false); };
  const addQty = (n: number) => setInForm((f) => ({ ...f, quantity: String(Math.min(10_000_000, (Math.floor(Number(f.quantity) || 0)) + n)) }));
  // Form Keluarkan Barang: pencarian nama/SKU + tombol jumlah cepat, sama seperti Barang Masuk.
  const outProduct = products.find((p) => p.id === outgoingForm.productId);
  const outMatches = outgoingForm.q.trim() ? products.filter((p) => `${p.name} ${p.sku}`.toLowerCase().includes(outgoingForm.q.trim().toLowerCase())).slice(0, 8) : [];
  const outQty = Math.max(0, Math.floor(Number(outgoingForm.quantity) || 0));
  const outAvailable = outProduct ? Math.max(0, outProduct.stock - outProduct.reserved) : 0;
  const pickOutgoing = (p: Product) => { setOutgoingForm((f) => ({ ...f, productId: p.id, q: p.name })); setOutOpen(false); };
  const addOutQty = (n: number) => setOutgoingForm((f) => ({ ...f, quantity: String(Math.min(10_000_000, (Math.floor(Number(f.quantity) || 0)) + n)) }));
  async function refreshIncomingHistory() {
    try {
      const [a, b] = await Promise.all(["IN", "RETURN"].map((t) => fetch(`/api/stock-movements?type=${t}`, { cache: "no-store" }).then((r) => r.json() as Promise<{ ok: boolean; movements?: MovementDTO[] }>)));
      const all = [...(a.movements ?? []), ...(b.movements ?? [])].filter((m) => m.type === "IN" || (m.type === "RETURN" && m.delta > 0 && /^Return/.test(m.reason)));
      setInHistory(all.sort((x, y) => y.createdAt.localeCompare(x.createdAt)).slice(0, 30));
    } catch { /* riwayat dimuat ulang saat halaman dibuka lagi */ }
  }
  useEffect(() => { if (view === "incoming") { setInForm((f) => (f.date ? f : { ...f, date: todayStr() })); void refreshIncomingHistory(); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [view]);
  async function submitIncoming() {
    if (inBusy) return;
    if (!inProduct) { setToast("Pilih nama barang dari daftar. Barang belum ada? Tambahkan dulu lewat Produk & Stok."); return; }
    if (inQty < 1) { setToast("Isi jumlah stok yang masuk (minimal 1)."); return; }
    setInBusy(true);
    try {
      const res = await fetch("/api/incoming", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ productId: inProduct.id, quantity: inQty, reason: inForm.reason, date: inForm.date || undefined, location: inForm.location.trim() || undefined, factory: inForm.factory.trim() || undefined, note: inForm.note.trim() || undefined }) });
      const data = (await res.json()) as { ok: boolean; product?: Product; message?: string };
      if (!res.ok || !data.ok || !data.product) throw new Error(data.message || "Gagal mencatat barang masuk.");
      const saved = data.product;
      setProducts((old) => old.map((p) => p.id === saved.id ? saved : p));
      setInForm({ ...EMPTY_IN, date: inForm.date, reason: inForm.reason });
      setToast(`${data.message ?? "Barang masuk dicatat"}. Stok sekarang ${fmt(saved.stock)}.`); schedulePush(); void refreshIncomingHistory();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal mencatat barang masuk.");
      void refreshProducts().catch(() => {});
    } finally { setInBusy(false); }
  }
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("gudangsync-theme-v1");
      if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);
      const savedPalette = localStorage.getItem("gudangsync-palette-v1");
      if (savedPalette && PALETTES.some((x) => x.id === savedPalette)) setPalette(savedPalette);
      const savedApi = localStorage.getItem("gudangsync-custom-api-v1");
      if (savedApi) setApiConfig({ name: "API Gudang Saya", baseUrl: "", productsPath: "/products", apiKey: "", authHeader: "Authorization", authPrefix: "Bearer ", mode: "pull", ...(JSON.parse(savedApi) as Partial<ApiConfig>) });
      const savedThreshold = localStorage.getItem("gudangsync-threshold-v1");
      if (savedThreshold) setThreshold(Math.max(1, Number(savedThreshold) || 15));
    } catch { setToast("Data lokal tidak dapat dibaca."); }
  }, []);

  useEffect(() => { localStorage.setItem("gudangsync-theme-v1", theme); document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { try { localStorage.setItem("gudangsync-palette-v1", palette); } catch {} if (palette === "kardus") delete document.documentElement.dataset.palette; else document.documentElement.dataset.palette = palette; }, [palette]);
  useEffect(() => { localStorage.setItem("gudangsync-threshold-v1", String(threshold)); }, [threshold]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(""), 3200); return () => window.clearTimeout(timer); }, [toast]);

  const lowStock = products.filter((p) => p.stock - p.reserved <= threshold);
  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
  const totalValue = products.reduce((sum, p) => sum + p.stock * p.price, 0);
  const PAGE_SIZE = 20;
  const [sortStock, setSortStock] = useState<"none" | "most" | "least">("none");
  const [showAll, setShowAll] = useState(false);
  useEffect(() => { setShowAll(false); }, [query, filter, sortStock]);
  const filteredProducts = useMemo(() => products.filter((p) => {
    const matchesQuery = `${p.sku} ${p.name} ${p.category} ${p.location}`.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === "all" || (filter === "low" ? p.stock - p.reserved <= threshold : p.stock - p.reserved > threshold);
    return matchesQuery && matchesFilter;
  }), [products, query, filter, threshold]);
  const sortedProducts = useMemo(() => sortStock === "none" ? filteredProducts : [...filteredProducts].sort((a, b) => (sortStock === "most" ? b.stock - a.stock : a.stock - b.stock) || a.name.localeCompare(b.name, "id")), [filteredProducts, sortStock]);
  const visibleProducts = showAll ? sortedProducts : sortedProducts.slice(0, PAGE_SIZE);
  const hiddenCount = sortedProducts.length - visibleProducts.length;

  function saveApiConfig() {
    try {
      const url = new URL(apiConfig.baseUrl);
      if (!(["http:", "https:"].includes(url.protocol)) || !apiConfig.productsPath.trim().startsWith("/")) throw new Error("URL API atau path produk tidak valid.");
      localStorage.setItem("gudangsync-custom-api-v1", JSON.stringify(apiConfig));
      setToast("Pengaturan API disimpan di browser ini.");
    } catch (error) { setToast(error instanceof Error ? error.message : "Pengaturan API tidak valid."); }
  }
  async function runApiSync(mode: "test" | "pull" | "push") {
    if (!allow("sync:manage")) return;
    if (!apiConfig.baseUrl.trim()) { setToast("Isi URL dasar API terlebih dahulu."); return; }
    setApiBusy(true); setApiStatus("");
    try {
      const response = await fetch("/api/custom-sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ config: apiConfig, action: mode, products }) });
      const result = await response.json() as { ok?: boolean; message?: string; products?: Product[]; count?: number };
      if (!response.ok || !result.ok) throw new Error(result.message || "Permintaan API gagal.");
      if (mode === "pull" && result.products) {
        const incoming = result.products.map((item, index) => ({ ...item, id: item.id || `api-${item.sku}-${index}`, reserved: Number(item.reserved) || 0, updatedAt: item.updatedAt || new Date().toISOString() }));
        await postImport(incoming);
        setApiStatus(`${incoming.length} produk diterima dari API dan digabung berdasarkan SKU.`);
      } else if (mode === "push") setApiStatus(`${result.count ?? products.length} produk dikirim ke API.`);
      else setApiStatus(result.message || "API berhasil dihubungi.");
      setToast(mode === "test" ? "Tes koneksi API berhasil." : "Sinkronisasi API selesai.");
    } catch (error) { const message = error instanceof Error ? error.message : "Tidak dapat menghubungi API."; setApiStatus(message); setToast(message); }
    finally { setApiBusy(false); }
  }

  function openHistory(product: Product) { setHistorySku(product.sku); setView("history"); }
  function openNew() {
    if (!allow("product:write")) return;
    setEditing(null); setStockReason(""); setForm({ sku: "", name: "", category: "Umum", stock: "0", reserved: "0", price: "0", location: "Gudang utama" }); setModal(true);
  }
  function openEdit(product: Product) {
    if (!allow("product:write")) return;
    setEditing(product); setStockReason(""); setForm({ sku: product.sku, name: product.name, category: product.category, stock: String(product.stock), reserved: String(product.reserved), price: String(product.price), location: product.location }); setModal(true);
  }
  async function saveProduct() {
    if (!allow("product:write")) { setToast("Role Anda tidak bisa mengubah produk."); return; }
    const sku = form.sku.trim(); const name = form.name.trim();
    if (!sku || !name) { setToast("SKU dan nama produk wajib diisi."); return; }
    const stock = Number(form.stock);
    const reserved = form.reserved.trim() === "" ? 0 : Number(form.reserved);
    const price = Number(form.price);
    if (form.stock.trim() === "" || !Number.isFinite(stock) || stock < 0) { setToast("Stok fisik tidak boleh kosong atau kurang dari 0."); return; }
    if (!Number.isFinite(reserved) || reserved < 0) { setToast("Stok dipesan tidak boleh kurang dari 0."); return; }
    if (form.price.trim() === "" || !Number.isFinite(price) || price < 0) { setToast("Harga tidak boleh kosong atau kurang dari 0."); return; }
    if (products.some((p) => p.sku.toLowerCase() === sku.toLowerCase() && p.id !== editing?.id)) { setToast("SKU sudah digunakan produk lain."); return; }
    const payload = { sku, name, category: form.category.trim() || "Umum", stock, reserved, price, location: form.location.trim() || "Gudang utama", ...(editing && stock !== editing.stock ? { stockReason: stockReason.trim().slice(0, 200) } : {}) };
    try {
      const res = await fetch(editing ? `/api/products/${editing.id}` : "/api/products", { method: editing ? "PATCH" : "POST", headers: JSON_HEADERS, body: JSON.stringify(payload) });
      const data = (await res.json()) as { ok: boolean; product?: Product; message?: string };
      if (!res.ok || !data.ok || !data.product) throw new Error(data.message || "Gagal menyimpan produk.");
      const saved = data.product;
      setProducts((old) => editing ? old.map((p) => p.id === saved.id ? saved : p) : [saved, ...old]);
      setModal(false); setToast(editing ? "Produk berhasil diperbarui." : "Produk berhasil ditambahkan."); schedulePush();
    } catch (error) { setToast(error instanceof Error ? error.message : "Gagal menyimpan produk."); }
  }
  async function deleteProduct(product: Product) {
    if (!allow("product:delete")) { setToast("Hanya Owner yang bisa menghapus produk."); return; }
    if (!window.confirm(`Hapus produk ${product.name}?`)) return;
    try {
      const res = await fetch(`/api/products/${product.id}`, { method: "DELETE" });
      const data = (await res.json()) as { ok: boolean; message?: string };
      if (!res.ok || !data.ok) throw new Error(data.message || "Gagal menghapus produk.");
      setProducts((old) => old.filter((p) => p.id !== product.id)); setToast("Produk dihapus.");
    } catch (error) { setToast(error instanceof Error ? error.message : "Gagal menghapus produk."); }
  }
  /** Buat invoice & kurangi stok di server (satu transaksi, aman dari stok minus saat dua petugas bersamaan). */
  async function createOutgoing(product: Product, quantity: number, receiver: string) {
    if (outBusyRef.current) return;
    outBusyRef.current = true;
    try {
      const res = await fetch("/api/outgoing", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ productId: product.id, quantity, receiver }) });
      const data = (await res.json()) as { ok: boolean; message?: string; invoice?: OutgoingInvoice; product?: Product };
      if (!res.ok || !data.ok || !data.invoice) throw new Error(data.message || "Gagal membuat pengeluaran.");
      const inv = data.invoice, updated = data.product;
      if (updated) setProducts((old) => old.map((p) => p.id === updated.id ? updated : p));
      setOutgoingInvoices((old) => [inv, ...old]);
      setActiveInvoice(inv);
      setOutgoingForm({ productId: "", q: "", quantity: "", receiver: "" });
      setToast("Pengeluaran berhasil. Stok telah diperbarui."); schedulePush();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal membuat pengeluaran.");
      void refreshProducts().catch(() => {}); // tampilkan stok terbaru dari server
    } finally { outBusyRef.current = false; }
  }
  /** Kirim hasil impor (Excel / CSV / API) ke database; SKU yang sudah ada diperbarui, yang baru ditambahkan. */
  async function postImport(list: Product[]) {
    const clean = (v: unknown) => Math.max(0, Math.round(Number(v) || 0));
    const products = list.filter((p) => p.sku && p.name).map((p) => ({ sku: String(p.sku), name: String(p.name), category: p.category || "Umum", stock: clean(p.stock), reserved: clean(p.reserved), price: Math.max(0, Number(p.price) || 0), location: p.location || "Gudang utama" }));
    const res = await fetch("/api/products/import", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ products }) });
    const data = (await res.json()) as { ok: boolean; message?: string; count?: number };
    if (!res.ok || !data.ok) throw new Error(data.message || "Gagal mengimpor ke database.");
    await refreshProducts(); schedulePush();
    return data.count ?? products.length;
  }
  function exportCsv() {
    if (!allow("data:export")) return;
    const rows = [["SKU", "Nama Produk", "Kategori", "Stok Fisik", "Stok Dipesan", "Stok Tersedia", "Harga", "Lokasi", "Diperbarui"], ...products.map((p) => [p.sku, p.name, p.category, p.stock, p.reserved, p.stock - p.reserved, p.price, p.location, p.updatedAt])];
    const csv = "\uFEFF" + rows.map((row) => row.map((v) => escapeCsv(v)).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" })); const link = document.createElement("a"); link.href = url; link.download = `gudangsync-stok-${new Date().toISOString().slice(0, 10)}.csv`; link.click(); URL.revokeObjectURL(url); setToast("File CSV berhasil diekspor dan bisa dibuka di Excel.");
  }
  async function exportExcel() {
    if (!allow("data:export")) return;
    try {
      const XLSX = await import("xlsx");
      const rows = [
        ["SKU", "Nama Produk", "Kategori", "Stok Fisik", "Stok Dipesan", "Stok Tersedia", "Harga", "Lokasi", "Diperbarui"],
        ...products.map((p) => [p.sku, p.name, p.category, p.stock, p.reserved, p.stock - p.reserved, p.price, p.location, p.updatedAt]),
      ];
      const worksheet = XLSX.utils.aoa_to_sheet(rows);
      worksheet["!cols"] = [{ wch: 18 }, { wch: 32 }, { wch: 20 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 18 }, { wch: 22 }, { wch: 26 }];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Inventori");
      XLSX.writeFile(workbook, "GudangSync-Inventori.xlsx");
      setToast("File Excel terbaru berhasil diekspor: GudangSync-Inventori.xlsx");
    } catch (error) {
      setToast(error instanceof Error ? `Gagal mengekspor Excel: ${error.message}` : "Gagal mengekspor Excel.");
    }
  }

  async function importExcel(file: File) {
    const XLSX = await import("xlsx");
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array", cellDates: false });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    if (!firstSheet) throw new Error("File Excel tidak memiliki sheet.");
    const rows = XLSX.utils.sheet_to_json<unknown[]>(firstSheet, { header: 1, defval: "", raw: true });
    if (rows.length < 2) throw new Error("Sheet Excel tidak berisi data produk.");
    const headers = rows[0].map((h) => String(h ?? "").trim().toLowerCase());
    const index = (...names: string[]) => headers.findIndex((h) => names.includes(h));
    const skuIndex = index("sku", "kode sku");
    const nameIndex = index("nama produk", "nama", "name", "product name");
    if (skuIndex < 0 || nameIndex < 0) throw new Error("Kolom wajib di Excel: SKU dan Nama Produk.");
    const read = (row: unknown[], names: string[], fallback: string) => {
      const idx = index(...names);
      return idx < 0 ? fallback : String(row[idx] ?? fallback).trim();
    };
    const parseNumber = (value: unknown, fallback = 0) => {
      if (typeof value === "number") return value;
      const raw = String(value ?? "").trim();
      if (!raw || raw === "-") return fallback;
      const normalized = raw.replace(/\s/g, "").replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", ".");
      return Number(normalized);
    };
    const now = new Date().toISOString();
    const mapped = rows.slice(1).map((row, i): Product | null => {
      const sku = String(row[skuIndex] ?? "").trim();
      const name = String(row[nameIndex] ?? "").trim();
      if (!sku || !name) return null;
      const stock = parseNumber(read(row, ["stok fisik", "stok", "stock"], "0"));
      const reserved = parseNumber(read(row, ["stok dipesan", "reserved"], "0"));
      const price = parseNumber(read(row, ["harga", "price"], "0"));
      if (![stock, reserved, price].every(Number.isFinite) || stock < 0 || reserved < 0 || price < 0) {
        throw new Error(`Baris ${i + 2}: stok, stok dipesan, dan harga harus berupa angka tidak negatif.`);
      }
      return {
        id: `excel-${sku}-${i}`,
        sku,
        name,
        category: read(row, ["kategori", "category"], "Umum") || "Umum",
        stock,
        reserved,
        price,
        location: read(row, ["lokasi", "location"], "Gudang utama") || "Gudang utama",
        updatedAt: now,
      };
    }).filter((p): p is Product => p !== null);
    if (!mapped.length) throw new Error("Tidak ada baris produk valid di file Excel.");
    const count = await postImport(mapped);
    setToast(`${count} produk berhasil diimpor/diperbarui dari Excel berdasarkan SKU.`);
    setView("products");
  }

  function parseCsv(text: string): string[][] {
    const rows: string[][] = []; let row: string[] = []; let cell = ""; let quoted = false;
    const source = text.replace(/^\uFEFF/, "");
    for (let i = 0; i < source.length; i++) { const c = source[i]; if (c === '"' && quoted && source[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = !quoted; else if (c === "," && !quoted) { row.push(cell); cell = ""; } else if ((c === "\n" || c === "\r") && !quoted) { if (c === "\r" && source[i + 1] === "\n") i++; row.push(cell); if (row.some((v) => v.trim())) rows.push(row); row = []; cell = ""; } else cell += c; }
    row.push(cell); if (row.some((v) => v.trim())) rows.push(row); return rows;
  }
  async function importCsv(event: ChangeEvent<HTMLInputElement>) {
    if (!allow("data:import")) { event.target.value = ""; setToast("Role Anda tidak bisa mengimpor data."); return; }
    const file = event.target.files?.[0]; if (!file) return;
    try {
      if (/\.(xlsx|xls)$/i.test(file.name)) {
        await importExcel(file);
        return;
      }
      const rows = parseCsv(await file.text()); if (rows.length < 2) throw new Error("File tidak berisi data produk.");
      const headers = rows[0].map((h) => h.trim().toLowerCase());
      const index = (...names: string[]) => headers.findIndex((h) => names.includes(h));
      const skuIndex = index("sku", "kode sku"); const nameIndex = index("nama produk", "nama", "name");
      if (skuIndex < 0 || nameIndex < 0) throw new Error("Kolom wajib: SKU dan Nama Produk. Gunakan template CSV dari tombol Ekspor.");
      const mapped = rows.slice(1).map((r, i): Product | null => {
        const sku = (r[skuIndex] ?? "").trim(); const name = (r[nameIndex] ?? "").trim(); if (!sku || !name) return null;
        const read = (names: string[], fallback: string) => { const idx = index(...names); return idx < 0 ? fallback : (r[idx] ?? fallback).trim(); };
        const stockRaw = read(["stok fisik", "stok", "stock"], "0"); const reservedRaw = read(["stok dipesan", "reserved"], "0"); const priceRaw = read(["harga", "price"], "0");
        const stock = Number(stockRaw); const reserved = reservedRaw === "" || reservedRaw === "-" ? 0 : Number(reservedRaw); const price = Number(priceRaw);
        if (![stock, reserved, price].every(Number.isFinite) || stock < 0 || reserved < 0 || price < 0) throw new Error(`Baris ${i + 2}: stok, stok dipesan, dan harga tidak boleh negatif.`);
        return { id: `import-${sku}-${i}`, sku, name, category: read(["kategori", "category"], "Umum") || "Umum", stock, reserved, price, location: read(["lokasi", "location"], "Gudang utama") || "Gudang utama", updatedAt: new Date().toISOString() };
      }).filter((p): p is Product => p !== null);
      if (!mapped.length) throw new Error("Tidak ada baris produk valid yang dapat diimpor.");
      const count = await postImport(mapped);
      setToast(`${count} produk berhasil diimpor/diperbarui.`); setView("products");
    } catch (error) { setToast(error instanceof Error ? error.message : "Gagal membaca file."); }
    finally { event.target.value = ""; }
  }

  const navItems = ([{ id: "dashboard", label: "Ringkasan", icon: "▦" }, { id: "products", label: "Produk & Stok", icon: "▤" }, { id: "incoming", label: "Barang Masuk", icon: "↙" }, { id: "outgoing", label: "Keluarkan Barang", icon: "↗" }, { id: "history", label: "Riwayat Stok", icon: "↺" }, { id: "finance", label: "Keuangan", icon: "¤" }, { id: "pos", label: "Kasir", icon: "▣" }, { id: "sync", label: "Sinkronisasi", icon: "⇄" }, { id: "users", label: "Pengguna", icon: "☺" }] as { id: View; label: string; icon: string }[]).filter((item) => canView(role, item.id));

  const goTop = () => { try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch {} };
  const afterSearch = () => { setGq(""); setGOpen(false); setMSearch(false); gRef.current?.blur(); gRefM.current?.blur(); };
  const pickProduct = (p: Product) => { setQuery(p.sku); setFilter("all"); setView("products"); afterSearch(); goTop(); };
  const submitSearch = () => { const q = gq.trim(); if (!q) return; setQuery(q); setFilter("all"); setView("products"); afterSearch(); goTop(); };
  const toggleMSearch = () => {
    if (mSearch) { setMSearch(false); setGq(""); gRefM.current?.blur(); return; }
    setMSearch(true); setGq("");
    gRefM.current?.focus({ preventScroll: true });
  };
  const resultItems = () => gResults.length
    ? gResults.map((p, i) => <button type="button" key={p.id} className="gresult" style={{ "--i": i } as CSSProperties} onClick={() => pickProduct(p)}><span className="product-mini-icon">{p.name.slice(0, 1).toUpperCase()}</span><span className="gtext"><strong>{p.name}</strong><small>{p.sku} · {p.category}</small></span><em>{fmt(p.stock - p.reserved)} unit</em></button>)
    : <div className="gempty"><Mascot pose="empty" size={34} /><span>Barang “{gq.trim()}” tidak ditemukan</span></div>;
  const searchIcon = <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>;
  const closeIcon = <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>;
  const desktopSearch = (
    <div className="gsearch gs-desktop"><span aria-hidden="true">⌕</span><input ref={gRef} value={gq} onChange={(e) => { setGq(e.target.value); setGOpen(true); }} onFocus={() => setGOpen(true)} onBlur={() => setGOpen(false)} onKeyDown={(e) => { if (e.key === "Enter") submitSearch(); if (e.key === "Escape") afterSearch(); }} placeholder="Cari produk atau SKU…  ( / )" aria-label="Cari produk" />{gOpen && gq.trim() && <div className="gresults" onMouseDown={(e) => e.preventDefault()}>{resultItems()}</div>}</div>
  );

  if (!me || !dataReady) return <main className="boot-screen">{skinReady ? <Mascot pose="carry" skin={prefs.skin} size={120} /> : <div style={{ width: 120, height: 120 }} aria-hidden="true" />}<span>Memuat…</span></main>;

  return <MotionConfig reducedMotion={prefs.anim ? "user" : "always"}><SkinContext.Provider value={prefs.skin}><main className="app-shell" data-theme={theme}>{isSeasonal(palette) && <SeasonBackdrop palette={palette} view={view} />}
    <aside className={`sidebar ${mSearch && gq.trim() ? "has-results" : ""}`} style={{ "--rows": Math.max(gResults.length, 1) } as CSSProperties}>
      <div className="brand"><div className="brand-logo-wrap"><BrandLogo className="brand-logo" /><span>RUANG KERJA STOK</span></div><button type="button" className={`m-search-btn ${mSearch ? "is-open" : ""}`} aria-label={mSearch ? "Tutup pencarian" : "Buka pencarian"} aria-expanded={mSearch} onClick={toggleMSearch}><span className="ms-ico ms-search">{searchIcon}</span><span className="ms-ico ms-close">{closeIcon}</span></button></div>
      <div className={`m-search-panel ${mSearch ? "open" : ""}`} aria-hidden={!mSearch}><div className="m-search-inner">
        <div className="m-search-field"><span className="m-search-lead">{searchIcon}</span><input ref={gRefM} value={gq} tabIndex={mSearch ? 0 : -1} enterKeyHint="search" autoComplete="off" onChange={(e) => setGq(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") submitSearch(); if (e.key === "Escape") { setMSearch(false); setGq(""); gRefM.current?.blur(); } }} placeholder="Cari produk atau SKU…" aria-label="Cari produk" />{gq && <button type="button" className="m-search-clear" aria-label="Hapus pencarian" onMouseDown={(e) => e.preventDefault()} onClick={() => { setGq(""); gRefM.current?.focus({ preventScroll: true }); }}>{closeIcon}</button>}</div>
      </div></div>
      {mSearch && gq.trim() && <div className="m-results-anchor"><div className="m-results" role="listbox" onMouseDown={(e) => e.preventDefault()}>{resultItems()}</div></div>}
      <div className="workspace-label">MENU UTAMA</div>
      <nav ref={navRef}>{navItems.map((item, idx) => <button key={item.id} style={{ "--n": idx } as CSSProperties} data-view={item.id} className={`nav-item ${view === item.id ? "active" : ""}`} onClick={() => setView(item.id)}><span className="nav-icon">{item.icon}</span>{item.label}{item.id === "products" && <span className="nav-count">{products.length}</span>}</button>)}</nav>
      <StreakFlame />
      <div className="sidebar-bottom"><div className="connection-dot"/><div><strong>Mode lokal aktif</strong><span>API Shopee belum terhubung</span></div></div>
      <div className="sidebar-foot">GudangSync <span>v1.0</span></div>
    </aside>
    <section className="main-area">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>{navItems.find((i) => i.id === view)?.label}</strong></div>{desktopSearch}<div className="topbar-right"><span className={`role-pill role-${role.toLowerCase()}`} title={ROLE_META[role].desc}>{ROLE_META[role].short}</span><span className="demo-pill"><i/> DATA DEMO</span><NotificationBell role={role} onOpenView={(v, sku) => { if (v === "history") setHistorySku(sku ?? ""); setView(v); }} onNew={(n) => setToast(n.count > 1 ? `${n.count} notifikasi baru` : n.title)} /><button className="avatar" style={{ background: "transparent", padding: 0 }} onClick={openProfile} aria-label="Profil & pengaturan" title={`${profile.name || accountName(me)} · ${me.email} · ${roleLabel}`}><ProfileAvatar profile={profile} size={38} /></button></div></header>
      {isSeasonal(palette) ? <><div className="vn-hang hb"><HangDecor palette={palette} view={view} layer="back" /></div><div className="vn-hang"><HangDecor palette={palette} view={view} layer="front" /></div></> : view === "dashboard" && <div className="vn-hang">{hasOwnDecor(palette) ? <HangDecor palette={palette} /> : <VineHang />}</div>}
      <div className="content" key={view} data-view={view}>
        {view === "dashboard" && canView(role, "dashboard") && <>
          <div className="page-heading hero"><div><div className="eyebrow">{hour === null ? "RINGKASAN GUDANG" : hour < 11 ? "SELAMAT PAGI" : hour < 15 ? "SELAMAT SIANG" : hour < 18 ? "SELAMAT SORE" : "SELAMAT MALAM"}</div><h1>{`Halo, ${(profile.name.trim() || accountName(me)).split(/\s+/)[0]}!`}</h1><span className="hero-email" style={{ display: "block", margin: "-2px 0 8px", fontSize: 13, opacity: 0.7, wordBreak: "break-all" }}>{me.email}</span><p>{!prefs.lowAlert ? "Selamat bekerja! Ringkasan gudang ada di bawah ini." : lowStock.length ? `Ada ${lowStock.length} produk yang stoknya mulai menipis. Yuk dicek dulu.` : "Semua stok terlihat aman hari ini. Gudang dalam kondisi nyaman."}</p>{allow("product:write") && <button className="primary-btn" onClick={openNew}><span>＋</span> Tambah produk</button>}</div><Mascot pose={lowStock.length && prefs.lowAlert ? "warn" : "wave"} skin={prefs.skin} size={196} title="Klik aku!" /></div>
          <div className="notice"><div className="notice-icon">i</div><div><strong>Belum terhubung ke Shopee</strong><p>Data saat ini tersimpan di browser perangkat ini. Impor file Excel (.xlsx) atau CSV untuk mulai menggunakan data produk sendiri.</p></div>{allow("sync:manage") && <button className="notice-action" onClick={() => setView("sync")}>Lihat koneksi <span>→</span></button>}</div>
          <div className="stats-grid"><article className="stat-card"><div className="stat-top"><span>Total produk</span><span className="stat-icon blue">▤</span></div><div className="stat-value">{fmt(products.length)}</div><div className="stat-foot">SKU terdaftar di inventori</div></article><article className="stat-card"><div className="stat-top"><span>Total stok fisik</span><span className="stat-icon violet">▦</span></div><div className="stat-value">{fmt(totalUnits)} <small>unit</small></div><div className="stat-foot">Termasuk stok yang dipesan</div></article><article className="stat-card"><div className="stat-top"><span>Stok hampir habis</span><span className="stat-icon amber">⚠</span></div><div className="stat-value">{fmt(lowStock.length)}</div><div className="stat-foot"><span className="warning-text">Perlu diperiksa</span> · batas {threshold} unit</div></article><article className="stat-card"><div className="stat-top"><span>Nilai persediaan</span><span className="stat-icon green">Rp</span></div><div className="stat-value money-value">{money(totalValue)}</div><div className="stat-foot">Perkiraan berdasarkan harga produk</div></article></div>
          <div className="dashboard-grid"><section className="card table-card"><div className="card-heading"><div><h2>Produk terbaru</h2><p>Ringkasan produk dalam inventori</p></div><button className="text-btn" onClick={() => setView("products")}>Lihat semua <span>→</span></button></div><ProductTable products={[...products].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5)} threshold={threshold} onEdit={openEdit} onDelete={deleteProduct} canEdit={allow("product:write")} canDelete={allow("product:delete")} compact/></section><section className="card low-card"><div className="card-heading"><div><h2>Perhatian stok</h2><p>Stok tersedia di bawah batas</p></div><span className="count-badge">{lowStock.length}</span></div>{lowStock.length ? <div className="low-list">{lowStock.slice(0, 5).map((p) => <div className="low-item" key={p.id}><div className="product-mini-icon">{p.name.slice(0, 1).toUpperCase()}</div><div className="low-info"><strong>{p.name}</strong><span>{p.sku}</span></div><span className="stock-warning">{fmt(p.stock - p.reserved)} unit</span></div>)}</div> : <div className="empty-state"><Mascot pose="celebrate" size={110} /><strong>Semua stok aman</strong><p>Tidak ada produk di bawah batas stok.</p></div>}<button className="secondary-btn full-btn" onClick={() => { setFilter("low"); setView("products"); }}>Periksa stok rendah <span>→</span></button></section></div>
          {(allow("data:import") || allow("data:export")) && <section className="card quick-card"><div><div className="quick-icon">⇅</div><div><h2>Kelola data inventori</h2><p>Impor dan ekspor file Excel (.xlsx) untuk memperbarui data inventori berdasarkan SKU.</p></div></div><div className="quick-actions">{allow("data:import") && <button className="secondary-btn" onClick={() => fileRef.current?.click()}>↑ Impor Excel / CSV</button>}{allow("data:export") && <button className="secondary-btn" onClick={() => void exportExcel()}>↓ Ekspor Excel</button>}</div></section>}
        </>}
        {view === "products" && <><div className="page-heading"><div><div className="eyebrow">MANAJEMEN INVENTORI</div><h1>Produk & Stok</h1><p>Kelola SKU, jumlah stok, harga, dan lokasi penyimpanan.</p></div>{allow("product:write") && <button className="primary-btn" onClick={openNew}><span>＋</span> Tambah produk</button>}</div><div className="toolbar"><div className="search-box"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama produk, SKU, kategori..."/></div><select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter stok"><option value="all">Semua stok</option><option value="low">Stok hampir habis</option><option value="safe">Stok aman</option></select><div className="stock-sort" role="group" aria-label="Urutkan stok"><button type="button" className={sortStock === "most" ? "on" : ""} aria-pressed={sortStock === "most"} onClick={() => setSortStock((v) => v === "most" ? "none" : "most")} title="Urutkan dari stok terbanyak">↑ Terbanyak</button><button type="button" className={sortStock === "least" ? "on" : ""} aria-pressed={sortStock === "least"} onClick={() => setSortStock((v) => v === "least" ? "none" : "least")} title="Urutkan dari stok terendah">↓ Terendah</button></div><button className="secondary-btn sheet-btn" disabled={sheet.busy} onClick={() => void syncSheet({ force: true })} title="Samakan semua stok dengan Google Sheet sekarang">{sheet.busy ? "Menyinkron…" : "↻ Sinkron Google Sheet"}</button>{allow("data:import") && <button className="secondary-btn" onClick={() => fileRef.current?.click()}>↑ Impor Excel</button>}{allow("data:export") && <button className="secondary-btn" onClick={() => void exportExcel()}>↓ Ekspor Excel</button>}</div><section className="card full-table-card"><div className="table-summary"><span>Menampilkan <strong>{visibleProducts.length}</strong> dari <strong>{sortedProducts.length}</strong> produk{sortedProducts.length !== products.length && <> (total {products.length})</>}{sortStock !== "none" && <> · urut stok {sortStock === "most" ? "terbanyak ↑" : "terendah ↓"}</>}</span><span>Stok rendah: <strong className="warning-text">{lowStock.length}</strong></span></div><div className={`sheet-note ${sheet.ok === false ? "bad" : ""}`}><a href={SHEET_URL} target="_blank" rel="noreferrer">Sumber: Google Sheet</a><span>{sheet.busy ? "Menyinkron…" : sheet.ok ? `${sheet.msg} · ${sheet.writable ? "dua arah" : "sheet → web saja"} · cek otomatis tiap 15 dtk · terakhir ${new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(sheet.at))}` : sheet.ok === false ? `Gagal sinkron — memakai data tersimpan. ${sheet.msg}` : "Memakai data tersimpan, menunggu sinkronisasi…"}</span></div><ProductTable flash={flash} products={visibleProducts} threshold={threshold} onEdit={openEdit} onDelete={deleteProduct} onHistory={canView(role, "history") ? openHistory : undefined} canEdit={allow("product:write")} canDelete={allow("product:delete")}/>{filteredProducts.length === 0 && <div className="empty-state"><strong>Produk tidak ditemukan</strong><p>Coba ubah kata kunci atau filter.</p></div>}{sortedProducts.length > PAGE_SIZE && <div className="show-all-bar">{hiddenCount > 0 ? <button type="button" className="secondary-btn" onClick={() => setShowAll(true)}>Lihat semua ({fmt(sortedProducts.length)} produk) <span>↓</span></button> : <button type="button" className="secondary-btn" onClick={() => { setShowAll(false); goTop(); }}>Tampilkan {PAGE_SIZE} saja <span>↑</span></button>}</div>}</section></>}
        {view === "incoming" && allow("incoming:create") && <>
          <div className="page-heading"><div><div className="eyebrow">TRANSAKSI GUDANG</div><h1>Barang Masuk</h1><p>Tambah stok barang yang sudah ada — dari pabrik (baru) atau return. Tercatat otomatis di Riwayat Stok.</p></div></div>
          <div className="outgoing-layout">
            <section className="card outgoing-form-card"><div className="card-heading"><div><h2>Form barang masuk</h2><p>Ketik nama barang yang sama, lalu pilih dari daftar.</p></div><span className="status-badge local"><i/> Stok otomatis</span></div>
              <form className="outgoing-form in-form" onSubmit={(e) => { e.preventDefault(); void submitIncoming(); }}>
                <label className="in-picker">Nama barang <b>*</b>
                  <input value={inForm.q} autoComplete="off" placeholder="Ketik nama barang / SKU…" onChange={(e) => { setInForm({ ...inForm, q: e.target.value, productId: "" }); setInOpen(true); }} onFocus={() => setInOpen(true)} onBlur={() => window.setTimeout(() => setInOpen(false), 150)}/>
                  {inOpen && inForm.q.trim() && !inProduct && <div className="in-list" role="listbox">{inMatches.length ? inMatches.map((p) => <button type="button" key={p.id} className="in-opt" onMouseDown={(e) => e.preventDefault()} onClick={() => pickIncoming(p)}><strong>{p.name}</strong><small>{p.sku} · stok {fmt(p.stock)} · {p.location}</small></button>) : <div className="in-none">Barang “{inForm.q.trim()}” belum ada. Tambahkan dulu di Produk &amp; Stok.</div>}</div>}
                </label>
                {inProduct ? <div className="outgoing-product-preview"><div><span>SKU</span><strong>{inProduct.sku}</strong></div><div><span>Stok sekarang</span><strong>{fmt(inProduct.stock)} unit</strong></div><div><span>Stok setelah masuk</span><strong className="sh-up">{fmt(inProduct.stock + inQty)} unit</strong></div></div> : <div className="outgoing-product-hint">Pilih barang untuk melihat SKU dan stok saat ini.</div>}
                <div className="in-row">
                  <label>Tanggal masuk<input type="date" value={inForm.date} max={todayStr()} onChange={(e) => setInForm({ ...inForm, date: e.target.value })}/></label>
                  <label>Lokasi<input value={inForm.location} maxLength={120} placeholder="Rak A-01" onChange={(e) => setInForm({ ...inForm, location: e.target.value })}/></label>
                </div>
                <label>Pabrik<input value={inForm.factory} maxLength={80} placeholder="Nama pabrik / pemasok (opsional)" onChange={(e) => setInForm({ ...inForm, factory: e.target.value })}/></label>
                <div className="in-reason"><span>Alasan <b>*</b></span><div className="seg">{([["NEW", "Barang masuk (baru)"], ["RETURN", "Return"]] as const).map(([v, t]) => <button type="button" key={v} className={inForm.reason === v ? "on" : ""} onClick={() => setInForm({ ...inForm, reason: v })}>{t}</button>)}</div></div>
                <div className="in-qty"><span>Jumlah stok masuk <b>*</b></span>
                  <div className="in-qty-chips">{QUICK_QTY.map((n) => <button type="button" key={n} className="in-chip" onClick={() => addQty(n)}>+{n}</button>)}</div>
                  <div className="in-qty-box"><input type="number" min="1" step="1" inputMode="numeric" placeholder="Atau ketik jumlah di kolom ini (lebih dari 100 juga bisa)" value={inForm.quantity} onChange={(e) => setInForm({ ...inForm, quantity: e.target.value })} onKeyDown={(e) => { if (["-", "e", "E", ".", "+"].includes(e.key)) e.preventDefault(); }}/><button type="button" className="secondary-btn" onClick={() => setInForm({ ...inForm, quantity: "" })}>Reset</button></div>
                </div>
                <label>Catatan tambahan<input value={inForm.note} maxLength={80} placeholder="Opsional, mis. nomor surat jalan" onChange={(e) => setInForm({ ...inForm, note: e.target.value })}/></label>
                <button className="primary-btn outgoing-submit" type="submit" disabled={inBusy}>{inBusy ? "Menyimpan…" : `Simpan barang masuk${inQty ? ` (+${fmt(inQty)})` : ""}`} <span>→</span></button>
              </form>
            </section>
            <section className="card outgoing-history-card"><div className="card-heading"><div><h2>Barang masuk terbaru</h2><p>Dicatat juga di menu Riwayat Stok</p></div><button className="text-btn" type="button" onClick={() => { setHistorySku(""); setView("history"); }}>Riwayat stok <span>→</span></button></div>
              {inHistory.length ? <div className="outgoing-invoice-list">{inHistory.map((m) => <div className="outgoing-invoice-row" key={m.id}><div className="invoice-icon in-icon">+{fmt(m.delta)}</div><div className="invoice-row-info"><strong>{m.name}</strong><span>{m.sku} · stok {fmt(m.before)} → {fmt(m.after)}</span><small>{m.reason || MOVEMENT_LABEL[m.type]}</small></div><div className="invoice-row-actions"><small>{dateFmt(m.createdAt)}</small><small>{m.userName}</small></div></div>)}</div> : <div className="empty-state"><span>▤</span><strong>Belum ada barang masuk</strong><p>Catatan barang masuk dan return akan muncul di sini.</p></div>}
            </section>
          </div>
        </>}
        {view === "outgoing" && canView(role, "outgoing") && <>
          <div className="page-heading"><div><div className="eyebrow">TRANSAKSI GUDANG</div><h1>Keluarkan Barang</h1><p>Buat bukti pengeluaran barang dan kurangi stok secara otomatis.</p></div><button className="primary-btn outgoing-top-action" type="button" onClick={() => document.getElementById("outgoing-form")?.scrollIntoView({ behavior: "smooth", block: "center" })}><span>＋</span> Buat invoice</button></div>
          <div className="outgoing-layout">
            <section className="card outgoing-form-card" id="outgoing-form"><div className="card-heading"><div><h2>Form pengeluaran</h2><p>Isi data barang dan penerima untuk membuat invoice.</p></div><span className="status-badge local"><i/> Stok otomatis</span></div>
              <form className="outgoing-form" onSubmit={(e) => { e.preventDefault(); const product = products.find((p) => p.id === outgoingForm.productId); const quantity = Number(outgoingForm.quantity); const receiver = outgoingForm.receiver.trim(); if (!product) { setToast("Pilih produk yang akan dikeluarkan."); return; } if (!receiver) { setToast("Nama penerima wajib diisi."); return; } if (!Number.isInteger(quantity) || quantity < 1) { setToast("Jumlah barang minimal 1."); return; } const available = product.stock - product.reserved; if (quantity > available) { setToast(`Stok tersedia hanya ${fmt(Math.max(0, available))} unit.`); return; } void createOutgoing(product, quantity, receiver); }}>
                <label className="in-picker">Nama produk / SKU <b>*</b>
                  <input value={outgoingForm.q} autoComplete="off" placeholder="Ketik nama barang / SKU…" onChange={(e) => { setOutgoingForm({ ...outgoingForm, q: e.target.value, productId: "" }); setOutOpen(true); }} onFocus={() => setOutOpen(true)} onBlur={() => window.setTimeout(() => setOutOpen(false), 150)}/>
                  {outOpen && outgoingForm.q.trim() && !outProduct && <div className="in-list" role="listbox">{outMatches.length ? outMatches.map((p) => <button type="button" key={p.id} className="in-opt" onMouseDown={(e) => e.preventDefault()} onClick={() => pickOutgoing(p)}><strong>{p.name}</strong><small>{p.sku} · stok tersedia {fmt(Math.max(0, p.stock - p.reserved))} · {p.location}</small></button>) : <div className="in-none">Barang “{outgoingForm.q.trim()}” tidak ditemukan.</div>}</div>}
                </label>
                {outProduct ? <div className="outgoing-product-preview"><div><span>SKU</span><strong>{outProduct.sku}</strong></div><div><span>Stok tersedia</span><strong>{fmt(outAvailable)} unit</strong></div><div><span>Stok setelah keluar</span><strong className={outQty > outAvailable ? "sh-down" : ""}>{outQty > outAvailable ? "Melebihi stok" : `${fmt(outAvailable - outQty)} unit`}</strong></div></div> : <div className="outgoing-product-hint">Pilih produk untuk melihat SKU dan stok tersedia.</div>}
                <div className="in-qty"><span>Jumlah barang keluar <b>*</b></span>
                  <div className="in-qty-chips">{QUICK_QTY.map((n) => <button type="button" key={n} className="in-chip" onClick={() => addOutQty(n)}>+{n}</button>)}</div>
                  <div className="in-qty-box"><input type="number" min="1" step="1" inputMode="numeric" placeholder="Atau ketik jumlah di kolom ini (lebih dari 100 juga bisa)" value={outgoingForm.quantity} onChange={(e) => setOutgoingForm({ ...outgoingForm, quantity: e.target.value })} onKeyDown={(e) => { if (["-", "e", "E", ".", "+"].includes(e.key)) e.preventDefault(); }}/><button type="button" className="secondary-btn" onClick={() => setOutgoingForm({ ...outgoingForm, quantity: "" })}>Reset</button></div>
                </div>
                <label>Nama yang menerima <b>*</b><input required value={outgoingForm.receiver} onChange={(e) => setOutgoingForm({ ...outgoingForm, receiver: e.target.value })} placeholder="Nama lengkap penerima" maxLength={120}/></label>
                <div className="outgoing-total"><span>Total nilai barang{outProduct ? ` · ${money(outProduct.price)} / unit` : ""}</span><strong>{money((outProduct?.price ?? 0) * outQty)}</strong></div>
                <button className="primary-btn outgoing-submit" type="submit">{`Buat Invoice & Kurangi Stok${outQty ? ` (−${fmt(outQty)})` : ""}`} <span>→</span></button>
              </form>
            </section>
            <section className="card outgoing-history-card"><div className="card-heading"><div><h2>Riwayat invoice</h2><p>{outgoingInvoices.length} transaksi pengeluaran tersimpan</p></div></div>{outgoingInvoices.length ? <div className="outgoing-invoice-list">{outgoingInvoices.map((inv) => <div className="outgoing-invoice-row" key={inv.id}><div className="invoice-icon">INV</div><div className="invoice-row-info"><strong>{inv.invoiceNo}</strong><span>{inv.name} · {inv.quantity} unit</span><small>Penerima: {inv.receiver}</small></div><div className="invoice-row-actions"><strong>{money(inv.price * inv.quantity)}</strong><button className="secondary-btn" type="button" onClick={() => setActiveInvoice(inv)}>Lihat invoice</button></div></div>)}</div> : <div className="empty-state"><span>▤</span><strong>Belum ada pengeluaran</strong><p>Invoice akan muncul di sini setelah transaksi dibuat.</p></div>}</section>
          </div>
        </>}
        {view === "history" && canView(role, "history") && <><div className="page-heading"><div><div className="eyebrow">AUDIT STOK</div><h1>Riwayat Stok</h1><p>Catatan setiap perubahan stok: siapa yang mengubah, kapan, berapa, dan kenapa.</p></div></div><StockHistoryPanel sku={historySku} onSkuChange={setHistorySku} canExport={allow("data:export")} onToast={setToast}/></>}
        {view === "finance" && allow("finance:view") && <FinancePanel invoices={outgoingInvoices} canWrite={allow("finance:write")} onToast={setToast}/>}
        {view === "pos" && allow("pos:sell") && <PosPanel products={products} canManage={allow("pos:void")} onProducts={(list) => setProducts((old) => old.map((p) => list.find((x) => x.id === p.id) ?? p))} onToast={setToast}/>}
        {view === "sync" && canView(role, "sync") && <><div className="page-heading"><div><div className="eyebrow">INTEGRASI API</div><h1>Sinkronisasi API</h1><p>Hubungkan GudangSync ke API milik Anda melalui pengaturan di bawah.</p></div></div><section className="card settings-card api-config-card"><div className="card-heading"><div><h2>API kustom</h2><p>Atur endpoint REST API yang menerima atau mengirim data produk.</p></div><span className={`status-badge ${apiConfig.baseUrl ? "local" : "offline"}`}><i/>{apiConfig.baseUrl ? "Dikonfigurasi" : "Belum diatur"}</span></div><div className="api-form-grid"><label>Nama koneksi<input value={apiConfig.name} onChange={(e) => setApiConfig({ ...apiConfig, name: e.target.value })} placeholder="API Gudang Saya" /></label><label>URL dasar API<input type="url" value={apiConfig.baseUrl} onChange={(e) => setApiConfig({ ...apiConfig, baseUrl: e.target.value })} placeholder="https://api.contoh.com" autoComplete="url" /></label><label>Path endpoint produk<input value={apiConfig.productsPath} onChange={(e) => setApiConfig({ ...apiConfig, productsPath: e.target.value })} placeholder="/products" /></label><label>Header autentikasi<input value={apiConfig.authHeader} onChange={(e) => setApiConfig({ ...apiConfig, authHeader: e.target.value })} placeholder="Authorization" /></label><label>API key / token<input type="password" value={apiConfig.apiKey} onChange={(e) => setApiConfig({ ...apiConfig, apiKey: e.target.value })} placeholder="Masukkan token API" autoComplete="new-password" /></label><label>Prefix token<input value={apiConfig.authPrefix} onChange={(e) => setApiConfig({ ...apiConfig, authPrefix: e.target.value })} placeholder="Bearer " /></label></div><div className="api-help"><strong>Format API yang didukung</strong><p>Endpoint produk harus menerima GET untuk membaca produk dan POST dengan JSON {`{ products: [...] }`} untuk mengirim produk. Data masuk sebaiknya berupa array produk atau objek dengan properti <code>products</code>. Field minimum: <code>sku</code>, <code>name</code>, <code>stock</code>.</p></div><div className="settings-actions api-actions"><button className="secondary-btn" disabled={apiBusy} onClick={() => { saveApiConfig(); void runApiSync("test"); }}>{apiBusy ? "Memproses…" : "Tes koneksi"}</button><button className="secondary-btn" disabled={apiBusy} onClick={saveApiConfig}>Simpan pengaturan</button><button className="primary-btn" disabled={apiBusy} onClick={() => { saveApiConfig(); void runApiSync("pull"); }}>Ambil stok dari API</button><button className="primary-btn" disabled={apiBusy} onClick={() => { saveApiConfig(); void runApiSync("push"); }}>Kirim stok ke API</button></div>{apiStatus && <div className="api-result" role="status">{apiStatus}</div>}<p className="api-security-note">Keamanan: pengaturan saat ini disimpan di browser perangkat ini. Untuk penggunaan produksi, jangan gunakan token admin permanen di browser; gunakan token terbatas dan endpoint API melalui server yang Anda kendalikan. API pihak ketiga harus mengizinkan koneksi dari server ini.</p></section><section className="card sync-history"><div className="card-heading"><div><h2>Integrasi Shopee</h2><p>API Shopee resmi memiliki proses autentikasi dan tanda tangan request tersendiri.</p></div><a href="https://open.shopee.com/" target="_blank" rel="noreferrer">Buka Shopee Open Platform ↗</a></div><p>Endpoint API kustom di atas cocok untuk API REST Anda sendiri. Untuk Shopee, diperlukan implementasi autentikasi resmi Shopee Open Platform, bukan hanya API key biasa.</p></section></>}
        {view === "users" && allow("users:manage") && <><div className="page-heading"><div><div className="eyebrow">AKSES & KEAMANAN</div><h1>Pengguna</h1><p>Kelola akun dan role. Hanya Owner yang bisa membuka halaman ini.</p></div></div><UsersPanel onToast={setToast}/></>}
      </div>
      <footer className="main-footer"><span>© 2026 GudangSync</span><span>Manajemen inventori <b>•</b> Data tersimpan di server</span></footer>
    </section>
    <input ref={fileRef} className="hidden-file" type="file" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv" onChange={importCsv}/>
    {toast && <div className="toast" role="status"><span>✓</span>{toast}<button onClick={() => setToast("")} aria-label="Tutup notifikasi">×</button></div>}
    {activeInvoice && <div className="modal-backdrop invoice-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setActiveInvoice(null); }}><section className="invoice-modal" role="dialog" aria-modal="true" aria-labelledby="invoice-title"><div className="invoice-toolbar"><span>Pratinjau invoice</span><div><button className="secondary-btn" onClick={() => window.print()}>Cetak / Simpan PDF</button><button className="close-btn" onClick={() => setActiveInvoice(null)} aria-label="Tutup invoice">×</button></div></div><article className="invoice-paper" id="invoice-print"><div className="invoice-paper-header"><div><div className="invoice-brand"><img className="invoice-logo" src="/brand/logo-sr12-khalifa.png" alt="SR12 Khalifa" width={1128} height={239} /></div><p>Bukti Pengeluaran Barang</p></div><div className="invoice-number"><span>NO. INVOICE</span><strong>{activeInvoice.invoiceNo}</strong><small>{dateFmt(activeInvoice.createdAt)}</small></div></div><div className="invoice-divider"/><div className="invoice-recipient"><span>DITERIMA OLEH</span><strong>{activeInvoice.receiver}</strong><small>Dokumen pengeluaran inventori</small></div><table className="invoice-table"><thead><tr><th>Nama barang</th><th>SKU</th><th>Qty</th><th>Harga</th><th>Subtotal</th></tr></thead><tbody><tr><td>{activeInvoice.name}</td><td>{activeInvoice.sku}</td><td>{activeInvoice.quantity}</td><td>{money(activeInvoice.price)}</td><td>{money(activeInvoice.price * activeInvoice.quantity)}</td></tr></tbody></table><div className="invoice-grand-total"><span>Total nilai barang</span><strong>{money(activeInvoice.price * activeInvoice.quantity)}</strong></div><div className="invoice-signatures"><div><span>Disiapkan oleh</span><i/><small>Petugas gudang</small></div><div><span>Diterima oleh</span><i/><small>{activeInvoice.receiver}</small></div></div><div className="invoice-footnote">Invoice ini merupakan bukti pengeluaran barang yang tercatat pada GudangSync.</div></article><div className="invoice-bottom-actions"><button className="secondary-btn" onClick={() => GenCopyInvoice(activeInvoice, money, dateFmt)}>Salin detail invoice</button><button className="primary-btn" onClick={() => window.print()}>Cetak invoice / Simpan PDF</button></div></section></div>}
    {profileModal && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setProfileModal(false); }}><section className="product-modal profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title"><div className="modal-heading"><div><div className="eyebrow">AKUN & PENGATURAN</div><h2 id="profile-title">{profile.name.trim() || "Profil saya"}</h2></div><button className="close-btn" onClick={() => setProfileModal(false)} aria-label="Tutup">×</button></div>
<div className="pshell"><nav className="pnav"><div className="pgroup">Profile</div>{[["info","Informasi pribadi"],["security","Keamanan akun"],["password","Ganti password"]].map(([id, t]) => <button key={id} className={`ptab ${pTab === id ? "on" : ""}`} onClick={() => setPTab(id)}>{t}</button>)}<div className="pgroup">Settings</div>{[["appearance","Appearance"],["themedeco","Tema & Dekorasi"],["notif","Notifications"],["prefs","Preferences"],["data","Stok & Data"]].map(([id, t]) => <button key={id} className={`ptab ${pTab === id ? "on" : ""}`} onClick={() => setPTab(id)}>{t}</button>)}<div className="pgroup">Akun</div><button type="button" className="ptab ptab-logout" onClick={() => void logout()}>Keluar</button></nav>
<div className="pbody" key={pTab}>
{pTab === "info" && <><div className="profile-preview"><ProfileAvatar profile={profileDraft} size={84} /><div><strong>{profileDraft.name.trim() || "Nama kamu"}</strong><span>{roleLabel}</span></div></div>
<div className="swatch-label">Pilih avatar maskot</div><div className="avatar-grid">{AVATARS.map((a) => <button key={a.id} type="button" title={a.label} className={`pavatar ${profileDraft.avatar === a.id ? "on" : ""}`} onClick={() => setProfileDraft({ ...profileDraft, avatar: a.id })}><ProfileAvatar profile={{ ...profileDraft, avatar: a.id }} size={52} /></button>)}</div>
<div className="avatar-tools"><button type="button" className="secondary-btn" onClick={randomAvatar}>🎲 Acak</button><label className="secondary-btn filebtn">📷 Foto saya<input type="file" accept="image/*" hidden onChange={onPhoto} /></label><button type="button" className="secondary-btn" onClick={() => setProfileDraft({ ...profileDraft, avatar: "initials" })}>Aa Inisial</button></div>
{profileDraft.avatar === "initials" && <div className="swatches">{swatchColors.map((c) => <button key={c} type="button" className={`swatch ${profileDraft.color === c ? "on" : ""}`} style={{ background: c }} onClick={() => setProfileDraft({ ...profileDraft, color: c })} aria-label={`Warna ${c}`}/>)}</div>}
<div className="form-grid"><label>Nama<input value={profileDraft.name} onChange={(e) => setProfileDraft({ ...profileDraft, name: e.target.value })} placeholder="Nama kamu" maxLength={30}/></label><label>Role<input value={roleLabel} readOnly disabled/></label><label>Email akun<input type="email" value={me.email} readOnly disabled/></label></div>
<div className="profile-actions"><button className="secondary-btn" onClick={() => setProfileModal(false)}>Batal</button><button className="primary-btn" onClick={saveProfile}>Simpan profil</button></div></>}
{pTab === "security" && <><h3>Keamanan akun</h3><div className="pnote"><Mascot pose="info" size={84} /><p>Anda masuk sebagai {me.email} ({roleLabel}). Profil dan preferensi tampilan masih tersimpan di browser perangkat ini.</p></div><ul className="plist"><li><span>Penyimpanan</span><b>Browser ini (localStorage)</b></li><li><span>Login / autentikasi</span><b>Aktif (sesi server)</b></li><li><span>Role</span><b>{roleLabel}</b></li><li><span>Foto profil</span><b>{profile.photo ? "Tersimpan di perangkat" : "Tidak ada"}</b></li></ul><div className="settings-actions"><button className="secondary-btn" onClick={() => void logout()}>Keluar dari akun</button><button className="danger-btn" onClick={resetProfile}>Hapus data profil di perangkat ini</button></div></>}
{pTab === "password" && <><h3>Ganti password</h3><div className="pnote"><Mascot pose="info" size={84} /><p>Gunakan minimal 8 karakter dengan huruf dan angka.</p></div><div className="form-grid"><label>Password saat ini<input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })}/></label><label>Password baru<input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} placeholder="Minimal 8 karakter"/></label><label>Ulangi password baru<input type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })}/></label></div><div className="profile-actions"><button className="primary-btn" disabled={!pw.current || !pw.next} onClick={() => void changePassword()}>Ganti password</button></div></>}
{pTab === "appearance" && <><h3>Appearance</h3><div className="swatch-label">Tema</div><div className="seg">{([["light", "☀️ Terang"], ["dark", "🌙 Gelap"]] as const).map(([v, t]) => <button key={v} className={theme === v ? "on" : ""} onClick={() => setTheme(v)}>{t}</button>)}</div><div className="swatch-label">Maskot <small>(klik karakter untuk melihat aksinya)</small></div><div className="skin-grid">{SKINS.map((k) => <button key={k.id} type="button" className={`skin ${prefs.skin === k.id ? "on" : ""}`} onClick={() => updatePrefs({ skin: k.id })}><Mascot pose="wave" skin={k.id} size={92} delay={SKINS.findIndex((x) => x.id === k.id) * 0.7} /><span>{k.label}</span><small>{k.blurb}</small></button>)}</div><button type="button" className="secondary-btn" onClick={() => updatePrefs({ skin: SKINS[Math.floor(Math.random() * SKINS.length)].id })}>🎲 Maskot acak</button><Switch on={prefs.anim} onChange={(v) => updatePrefs({ anim: v })} label="Animasi" hint="Maskot bernapas dan bergoyang, gumpalan melayang, dan efek hover."/></>}
{pTab === "themedeco" && <><h3>Tema & Dekorasi</h3><section className="td-section"><div className="td-cat">Warna tema <small>(Kardus Lembut = bawaan)</small></div><PaletteGrid list={PALETTES.filter((k) => !k.special)} current={palette} onPick={setPalette} /><div className="td-cat">Special Day <span className="td-badge">Musiman</span><small>Tema hari besar</small></div><div className="td-soon">Halloween, Natal, Ramadan/Lebaran dan Valentine sudah punya dekorasi penuh (per menu, beranimasi). Tema musiman lainnya menyusul dan sementara memakai sulur dengan warna tema.</div><PaletteGrid list={PALETTES.filter((k) => k.special)} current={palette} onPick={setPalette} /></section><section className="td-section"><div className="swatch-label">Dekorasi tema <small>(ikut berganti mengikuti warna tema)</small></div><div className="td-preview">{hasOwnDecor(palette) ? <HangDecor palette={palette} /> : <VineHang />}<span className="td-preview-label">{PALETTES.find((x) => x.id === palette)?.deco}</span></div><Switch on={prefs.deco} onChange={(v) => updatePrefs({ deco: v })} label="Latar dekoratif" hint="Pola titik dan gumpalan warna di belakang halaman."/></section></>}
{pTab === "notif" && <><h3>Notifications</h3><Switch on={prefs.lowAlert} onChange={(v) => updatePrefs({ lowAlert: v })} label="Peringatan stok menipis di dashboard" hint="Sapaan dan maskot memperingatkan saat ada stok di bawah batas."/><Switch on={prefs.toast} onChange={(v) => updatePrefs({ toast: v })} label="Pesan konfirmasi (toast)" hint="Pesan singkat setelah menyimpan, mengimpor, atau menghapus."/></>}
{pTab === "data" && <><h3>Stok & Data</h3><div className="settings-heading"><div><h2>Batas stok hampir habis</h2><p>Produk akan ditandai jika stok tersedia sama dengan atau di bawah angka ini.</p></div><input className="threshold-input" type="number" min="1" max="100000" disabled={!allow("settings:threshold")} value={threshold} onChange={(e) => setThreshold(Math.max(1, Number(e.target.value) || 1))}/></div><div className="settings-divider"/><div className="settings-heading"><div><h2>Penyimpanan data</h2><p>Data produk saat ini disimpan di penyimpanan lokal browser ini. Data belum tersimpan di server.</p></div><span className="status-badge local"><i/> Lokal</span></div><div className="settings-actions">{allow("data:export") && <button className="secondary-btn" onClick={exportCsv}>↓ Cadangkan data ke CSV</button>}{allow("product:delete") && <button className="danger-btn" onClick={() => { if (window.confirm("Hapus semua produk dari penyimpanan lokal? Pastikan data sudah dicadangkan.")) { setProducts([]); setToast("Semua data produk lokal telah dihapus."); } }}>Hapus semua produk</button>}</div>{!allow("data:export") && <div className="locked-note">Role {roleLabel} tidak bisa mencadangkan atau menghapus data produk, dan tidak bisa mengubah batas stok.</div>}<div className="settings-divider"/><div className="settings-heading"><div><h2>Notifikasi browser</h2><p>Fitur notifikasi perangkat memerlukan konfigurasi server dan autentikasi.</p></div><button className="secondary-btn" onClick={() => setToast("Notifikasi dapat dikonfigurasi setelah autentikasi dan server tersedia.")}>Lihat status</button></div></>}
{pTab === "prefs" && <><h3>Preferences</h3><label className="pfield">Halaman awal saat dibuka<select value={canView(role, prefs.startView as View) && prefs.startView !== "settings" ? prefs.startView : homeView(role)} onChange={(e) => updatePrefs({ startView: e.target.value })}>{canView(role, "dashboard") && <option value="dashboard">Ringkasan</option>}{canView(role, "products") && <option value="products">Produk & Stok</option>}{canView(role, "outgoing") && <option value="outgoing">Keluarkan Barang</option>}{canView(role, "finance") && <option value="finance">Keuangan</option>}{canView(role, "pos") && <option value="pos">Kasir</option>}{canView(role, "sync") && <option value="sync">Sinkronisasi</option>}</select></label><Switch on={prefs.mascot} onChange={(v) => updatePrefs({ mascot: v })} label="Tampilkan maskot" hint="Dusi di dashboard dan tampilan kosong. Avatar profil tidak terpengaruh."/></>}
</div></div></section></div>}
        {modal && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(false); }}><section className="product-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><div className="eyebrow">DATA INVENTORI</div><h2 id="modal-title">{editing ? "Edit produk" : "Tambah produk baru"}</h2></div><button className="close-btn" onClick={() => setModal(false)} aria-label="Tutup">×</button></div><div className="form-grid"><label>SKU <b>*</b><input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="Contoh: SKU-007" autoFocus/></label><label>Nama produk <b>*</b><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nama produk"/></label><label>Kategori<input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Kategori"/></label><label>Lokasi penyimpanan<input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Rak A-01"/></label><label>Stok fisik<input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })}/></label><label>Stok dipesan<input type="number" min="0" step="1" value={form.reserved} onChange={(e) => setForm({ ...form, reserved: e.target.value })} onKeyDown={(e) => { if (e.key === "-" || e.key === "e" || e.key === "E") e.preventDefault(); }}/></label>{editing && form.stock.trim() !== "" && Number(form.stock) !== editing.stock && <label className="wide-field">Alasan perubahan stok (opsional)<input value={stockReason} maxLength={200} onChange={(e) => setStockReason(e.target.value)} placeholder={`Stok ${fmt(editing.stock)} → ${fmt(Number(form.stock) || 0)}. Contoh: salah hitung, barang rusak, stok datang`}/></label>}<label className="wide-field">Harga satuan (Rp)<input type="number" min="0" step="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} onKeyDown={(e) => { if (e.key === "-" || e.key === "e" || e.key === "E") e.preventDefault(); }}/></label></div><div className="modal-actions"><button className="secondary-btn" onClick={() => setModal(false)}>Batal</button><button className="primary-btn" onClick={saveProduct}>Simpan produk</button></div></section></div>}
  </main></SkinContext.Provider></MotionConfig>;
}

function GenCopyInvoice(invoice: OutgoingInvoice, moneyFormat: (value: number) => string, dateFormat: (value: string) => string) {
  const content = `INVOICE PENGELUARAN BARANG\nNomor: ${invoice.invoiceNo}\nTanggal: ${dateFormat(invoice.createdAt)}\nPenerima: ${invoice.receiver}\nBarang: ${invoice.name}\nSKU: ${invoice.sku}\nJumlah: ${invoice.quantity}\nHarga satuan: ${moneyFormat(invoice.price)}\nTotal: ${moneyFormat(invoice.price * invoice.quantity)}`;
  void navigator.clipboard.writeText(content);
}

function ProductTable({ products, threshold, onEdit, onDelete, onHistory, canEdit, canDelete, compact = false, flash }: { flash?: Set<string>; products: Product[]; threshold: number; onEdit: (p: Product) => void; onDelete: (p: Product) => void; onHistory?: (p: Product) => void; canEdit: boolean; canDelete: boolean; compact?: boolean }) {
  return <div className="table-scroll"><table><thead><tr><th>PRODUK</th><th>KATEGORI</th><th>STOK FISIK</th><th>STOK DIPESAN</th><th>TERSEDIA</th>{!compact && <th>HARGA</th>}<th>LOKASI</th><th>DIPERBARUI</th><th/></tr></thead><tbody>{products.map((p) => { const available = p.stock - p.reserved; const isLow = available <= threshold; return <tr key={p.id} className={flash?.has(p.id) ? "row-flash" : undefined}><td><div className="product-cell"><div className="product-avatar">{p.name.slice(0, 1).toUpperCase()}</div><div><strong>{p.name}</strong><span>{p.sku}</span></div></div></td><td><span className="category-pill">{p.category}</span></td><td>{fmt(p.stock)}</td><td>{p.reserved === 0 ? "-" : fmt(p.reserved)}</td><td><span className={`stock-pill ${isLow ? "low" : "safe"}`}><i/>{fmt(available)} unit</span></td>{!compact && <td className="price-cell">{money(p.price)}</td>}<td className="location-cell">{p.location}</td><td className="date-cell">{dateFmt(p.updatedAt)}</td><td><div className="row-actions">{onHistory && <button className="sh-open" onClick={() => onHistory(p)} aria-label={`Riwayat stok ${p.name}`} title="Riwayat stok produk ini">↺</button>}{canEdit && <button onClick={() => onEdit(p)} aria-label={`Edit ${p.name}`} title="Edit produk">✎</button>}{canDelete && <button onClick={() => onDelete(p)} aria-label={`Hapus ${p.name}`} title="Hapus produk">×</button>}</div></td></tr>; })}</tbody></table></div>;
}

function Switch({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return <button type="button" role="switch" aria-checked={on} className={`pswitch ${on ? "on" : ""}`} onClick={() => onChange(!on)}><span><strong>{label}</strong><small>{hint}</small></span><i><b/></i></button>;
}
