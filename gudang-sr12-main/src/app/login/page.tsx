"use client";

import { CSSProperties, FormEvent, PointerEvent as RPointerEvent, useCallback, useEffect, useRef, useState } from "react";
import LeafBorder from "../../components/LeafBorder";
import BrandLogo from "../../components/BrandLogo";
import { BaseDecor, HangDecor, hasOwnDecor, isSeasonal, SeasonBackdrop } from "../../components/ThemeDecor";
import VineHang from "../../components/VineHang";
import QrPocket from "../../components/QrPocket";
import Mascot from "../../components/Mascot";
import SrCrate from "../../components/SrCrate";

type Phase = "idle" | "typing" | "loading" | "error" | "success";

const svg = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Icon = {
  mail: <svg viewBox="0 0 24 24" {...svg}><rect x="3" y="5" width="18" height="14" rx="3.5" /><path d="m4 8 8 6 8-6" /></svg>,
  lock: <svg viewBox="0 0 24 24" {...svg}><rect x="4.5" y="10.5" width="15" height="10" rx="3.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></svg>,
  eye: <svg viewBox="0 0 24 24" {...svg}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></svg>,
  eyeOff: <svg viewBox="0 0 24 24" {...svg}><path d="M4 4l16 16M10 6a9.6 9.6 0 0 1 2-.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.7M6.6 7.6A16 16 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4-.9" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>,
  moon: <svg viewBox="0 0 24 24" {...svg}><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" /></svg>,
  sun: <svg viewBox="0 0 24 24" {...svg}><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></svg>,
  arrow: <svg viewBox="0 0 24 24" {...svg} strokeWidth={2.2}><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  check: <svg viewBox="0 0 24 24" {...svg} strokeWidth={3}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>,
  back: <svg viewBox="0 0 24 24" {...svg} strokeWidth={2.2} width="14" height="14"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>,
};

const Spark = ({ className }: { className: string }) => (
  <svg className={`lg-spark ${className}`} viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0c.8 5.6 4.4 9.2 10 10-5.6.8-9.2 4.4-10 10-.8-5.6-4.4-9.2-10-10C5.6 9.2 9.2 5.6 10 0Z" fill="currentColor" /></svg>
);

const Shapes = () => (
  <>
    <span className="lg-shape ring s1" /><span className="lg-shape sq s2" /><span className="lg-shape sq s3" /><span className="lg-shape ring s4" />
  </>
);

/** Desktop: sepuluh maskot satu ukuran dalam satu kelompok besar, selang-seling: semuanya hanya animasi idle dan tidak bisa diklik. Di mobile (<=900px) maskot cewe disembunyikan dan lima cowo mengisi barisan penuh (lihat auth.css). */
const CREW: { skin: string; delay: number; girl?: boolean }[] = [
  { skin: "ninja", delay: 0.4 },
  { skin: "belanja", delay: 0.7, girl: true },
  { skin: "jas", delay: 1.1 },
  { skin: "hijabi", delay: 2.1, girl: true },
  { skin: "paket", delay: 0 },
  { skin: "tani", delay: 1.3, girl: true },
  { skin: "pemancing", delay: 0.8 },
  { skin: "gomilku", delay: 3.0, girl: true },
  { skin: "petani", delay: 1.5 },
  { skin: "balerina", delay: 1.9, girl: true },
];
/** Animasi intro (produk jatuh, maskot melompat, lakban menempel) hanya sekali per kunjungan, walau Scene dipasang ulang. */
let introDone = false;
const INTRO_MS = 4300;

function Scene({ className = "" }: { className?: string }) {
  const [intro, setIntro] = useState(!introDone);
  useEffect(() => {
    if (!intro) return;
    const t = window.setTimeout(() => { introDone = true; setIntro(false); }, INTRO_MS);
    return () => window.clearTimeout(t);
  }, [intro]);
  return (
    <div className={`lg-scene crowd ${intro ? "intro" : ""} ${className}`}>
      <Spark className="a" /><Spark className="b" /><Spark className="c" />
      <SrCrate />
      <div className="lg-crew">
        {CREW.map((m, i) => <Mascot key={m.skin} skin={m.skin} pose="wave" size={220} delay={m.delay} interactive={false} className={`crew k${i}${m.girl ? " girl" : ""}`} />)}
      </div>
    </div>
  );
}

const FEATURES = ["Pantau stok secara real-time", "Catat barang masuk dan keluar", "Laporan tersusun otomatis"];

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(false);
  const [caps, setCaps] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [palette, setPalette] = useState("kardus");
  const [shake, setShake] = useState(0);
  const [nextPath, setNextPath] = useState("");

  // Panel geser: tertutup = layar sambutan menutupi kartu; terbuka = form tampil.
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState<{ x: number; p: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const gesture = useRef({ active: false, moved: false, startX: 0, startOpen: false, max: 1 });
  const suppressClick = useRef(false);

  useEffect(() => {
    try {
      const t = localStorage.getItem("gudangsync-theme-v1");
      if (t === "dark" || t === "light") setTheme(t);
    } catch {}
  }, []);
  useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("next") ?? "";
    if (n.startsWith("/") && !n.startsWith("//") && !n.includes("\\")) setNextPath(n);
  }, []);
  const goNext = useCallback(() => { window.setTimeout(() => { window.location.href = nextPath || "/"; }, 650); }, [nextPath]);
  useEffect(() => {
    try { const pal = localStorage.getItem("gudangsync-palette-v1"); if (pal && pal !== "kardus") { document.documentElement.dataset.palette = pal; setPalette(pal); } else delete document.documentElement.dataset.palette; } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("gudangsync-theme-v1", theme); } catch {}
  }, [theme]);
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => emailRef.current?.focus({ preventScroll: true }), 800);
    return () => window.clearTimeout(t);
  }, [open]);

  const travel = () => {
    const w = stageRef.current?.clientWidth ?? 1000;
    return window.matchMedia("(max-width:900px)").matches ? w + 80 : w * 0.4902;
  };
  const clampX = (v: number, max: number) => Math.min(max, Math.max(0, v));

  function onDown(e: RPointerEvent<HTMLElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    gesture.current = { active: true, moved: false, startX: e.clientX, startOpen: open, max: travel() };
  }
  function onMove(e: RPointerEvent<HTMLElement>) {
    const g = gesture.current;
    if (!g.active) return;
    const dx = e.clientX - g.startX;
    if (!g.moved) {
      if (Math.abs(dx) < 6) return;
      g.moved = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    }
    const x = clampX((g.startOpen ? g.max : 0) + dx, g.max);
    setDrag({ x, p: x / g.max });
  }
  function onUp(e: RPointerEvent<HTMLElement>) {
    const g = gesture.current;
    if (!g.active) return;
    g.active = false;
    if (!g.moved) return;
    const x = clampX((g.startOpen ? g.max : 0) + (e.clientX - g.startX), g.max);
    setOpen(g.startOpen ? x > g.max * 0.65 : x > g.max * 0.35);
    setDrag(null);
    suppressClick.current = true;
    window.setTimeout(() => { suppressClick.current = false; }, 60);
  }
  function onCancel() {
    gesture.current.active = false;
    setDrag(null);
  }
  const toggle = () => { if (!suppressClick.current) setOpen((o) => !o); };
  const reveal = () => { if (!suppressClick.current) setOpen(true); };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (phase === "loading" || phase === "success") return;
    setError("");
    setPhase("loading");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, remember }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) throw new Error(data.message || "Gagal masuk. Coba lagi.");
      setPhase("success");
      try { sessionStorage.setItem("gs-login-fresh", "1"); } catch {}
      goNext();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tidak dapat menghubungi server.");
      setPhase("error");
      setShake((n) => n + 1);
    }
  }

  const busy = phase === "loading" || phase === "success";
  const typing = (p: Phase) => (phase === "error" || phase === "idle" ? "typing" : p);
  const stageStyle = { "--p": drag ? drag.p : open ? 1 : 0 } as CSSProperties;

  return (
    <main className="lg-page">
      {isSeasonal(palette) && <SeasonBackdrop palette={palette} view="login" />}
      {hasOwnDecor(palette) ? <HangDecor palette={palette} className="lg-vines" /> : <VineHang className="lg-vines" />}
      {hasOwnDecor(palette) ? <BaseDecor palette={palette} className="lg-leaves" /> : <LeafBorder className="lg-leaves" />}
      <button type="button" className="lg-theme" onClick={() => setTheme(theme === "light" ? "dark" : "light")} aria-label="Ganti tema">
        {theme === "light" ? Icon.moon : Icon.sun}
      </button>

      <div ref={stageRef} className={`lg-stage${open ? " open" : ""}${drag ? " dragging" : ""}`} style={stageStyle}>
        {/* Form (tersembunyi sampai panel dibuka) */}
        <section className="lg-formside" aria-hidden={!open}>
          <div className="lg-formtop">
            <div className="lg-brand"><BrandLogo className="lg-logo-img" /></div>
            <button type="button" className="lg-back" onClick={() => setOpen(false)}>{Icon.back} Kembali</button>
          </div>

          <form key={shake} className={`lg-form ${phase === "error" ? "shake" : ""}`} onSubmit={submit} noValidate>
            <div className="lg-head">
              <h2>Selamat datang</h2>
              <p>Masuk dengan akun perusahaan untuk melanjutkan ke dashboard.</p>
            </div>

            <label className="lg-field">
              <span>Email</span>
              <div className="lg-input">
                {Icon.mail}
                <input ref={emailRef} type="email" inputMode="email" autoComplete="username" required placeholder="nama@perusahaan.com" value={email}
                  onChange={(e) => { setEmail(e.target.value); if (phase === "error") setPhase("idle"); }} disabled={busy} />
              </div>
            </label>

            <label className="lg-field">
              <span>Password</span>
              <div className="lg-input">
                {Icon.lock}
                <input type={show ? "text" : "password"} autoComplete="current-password" required placeholder="Masukkan password" value={password}
                  onChange={(e) => { setPassword(e.target.value); if (phase === "error") setPhase("idle"); }}
                  onFocus={() => setPhase((p) => typing(p) as Phase)}
                  onBlur={() => setPhase((p) => (p === "typing" ? "idle" : p))}
                  onKeyUp={(e) => setCaps(e.getModifierState?.("CapsLock") ?? false)} disabled={busy} />
                <button type="button" className="lg-eye" onClick={() => setShow((s) => !s)} aria-label={show ? "Sembunyikan password" : "Tampilkan password"} tabIndex={-1}>{show ? Icon.eyeOff : Icon.eye}</button>
              </div>
              {caps && <small className="lg-caps">Caps Lock sedang aktif.</small>}
            </label>

            <div className="lg-row">
              <label className="lg-check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} disabled={busy} /><i /> Remember me</label>
            </div>

            {error && <div className="lg-error" role="alert"><span>!</span>{error}</div>}

            <button className="primary-btn lg-submit" type="submit" disabled={busy || !email || !password}>
              {phase === "loading" ? <><i className="lg-spin" /> Memeriksa…</> : phase === "success" ? <>✓ Berhasil, membuka dashboard…</> : <>Masuk {Icon.arrow}</>}
            </button>

            <p className="lg-help">Forgot your password? Hubungi administrator gudang.</p>
          </form>

          <p className="lg-foot">© 2026 GudangSync</p>
        </section>

        {/* Panel geser: tarik ke kanan atau klik untuk membuka form */}
        <aside className="lg-art" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel}>
          <svg className="lg-wave" viewBox="0 0 80 640" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="lgGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="g1" /><stop offset=".55" className="g2" /><stop offset="1" className="g3" />
              </linearGradient>
            </defs>
            <path className="back" d="M80 0V640H26C48 600 2 556 26 508C52 460 2 410 24 360C50 310 2 258 26 206C52 154 6 84 28 0Z" />
            <path fill="url(#lgGrad)" d="M80 0V640H50C72 600 24 556 50 508C76 460 22 410 48 360C74 310 24 258 50 206C76 154 28 84 52 0Z" />
          </svg>

          <button type="button" className="lg-knob" onClick={toggle} aria-label={open ? "Tutup form login" : "Buka form login"}>
            <svg viewBox="0 0 24 24" {...svg} strokeWidth={2.4}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>

          {/* Layar sambutan (saat tertutup) */}
          <div className="lg-cover" aria-hidden={open}>
            <Shapes />
            <div className="lg-cover-brand"><img className="lg-logo-img" src="/brand/logo-sr12-khalifa-white.png" alt="SR12 Khalifa" width={1128} height={239} /></div>
            <div className="lg-cover-text">
              <h1>Stok rapi,<br />kerja jadi tenang.</h1>
              <p>Pantau stok, catat barang masuk dan keluar, serta kelola gudang dalam satu tempat.</p>
              <button type="button" className="lg-enter" onClick={reveal}>Masuk {Icon.arrow}</button>
              <p className="lg-hint">{Icon.arrow} Atau tarik panel ini ke kanan</p>
            </div>
            <Scene />
          </div>

          {/* Ringkasan (saat form terbuka) */}
          <div className="lg-side" aria-hidden={!open}>
            <Shapes />
            <h2>Kelola gudang<br />lebih ringan.</h2>
            <p>Semua pergerakan stok tercatat rapi dalam satu tempat.</p>
            <ul className="lg-feats">
              {FEATURES.map((f) => <li key={f}><i>{Icon.check}</i>{f}</li>)}
            </ul>
            <Scene className="sm" />
          </div>
        </aside>

        {/* QR masuk: terselip di tepi kartu, ditarik keluar saat diketuk (hanya di komputer) */}
        {!nextPath && <QrPocket remember={remember} onRememberChange={setRemember} onPhase={setPhase} onDone={goNext} disabled={busy} />}
      </div>
    </main>
  );
}
