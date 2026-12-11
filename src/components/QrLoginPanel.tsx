"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type QrPhase = "idle" | "typing" | "loading" | "error" | "success";
type View = "loading" | "ready" | "scanned" | "approved" | "denied" | "expired" | "error";
type Qr = { token: string; secret: string; expiresAt: number; size: number; path: string; host: string; reachable: boolean; note?: string };

const POLL_MS = 1500;
const AUTO_REFRESH_MAX = 3; // QR kedaluwarsa dimuat ulang otomatis paling banyak 3x berturut-turut tanpa interaksi

/**
 * Panel "Masuk dengan QR": membuat QR, memantau persetujuan dari HP, lalu menukar menjadi sesi.
 * `onPhase` dipakai agar maskot ikut bereaksi; `onDone` dipanggil setelah sesi terbit.
 */
export default function QrLoginPanel({ remember, onRememberChange, onPhase, onDone }: {
  remember: boolean; onRememberChange: (v: boolean) => void; onPhase: (p: QrPhase) => void; onDone: () => void;
}) {
  const [qr, setQr] = useState<Qr | null>(null);
  const [view, setView] = useState<View>("loading");
  const [left, setLeft] = useState(0);
  const [msg, setMsg] = useState("");
  const consuming = useRef(false);
  const auto = useRef(0);
  const alive = useRef(true);
  const gen = useRef(0); // nomor permintaan: abaikan balasan dari QR lama

  const start = useCallback(async () => {
    const my = ++gen.current;
    consuming.current = false;
    setView("loading"); setMsg(""); onPhase("idle");
    try {
      const res = await fetch("/api/auth/qr/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ remember }), cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!alive.current || my !== gen.current) return;
      if (!res.ok || !data.ok) throw new Error(data.message || "Gagal membuat QR.");
      setQr({ token: data.token, secret: data.secret, expiresAt: data.expiresAt, size: data.qr.size, path: data.qr.path, host: data.host, reachable: data.reachable, note: data.note });
      setLeft(Math.max(0, Math.ceil((data.expiresAt - Date.now()) / 1000)));
      setView("ready");
    } catch (e) {
      if (!alive.current || my !== gen.current) return;
      setMsg(e instanceof Error ? e.message : "Tidak dapat menghubungi server.");
      setView("error"); onPhase("error");
    }
  }, [remember, onPhase]);

  useEffect(() => { alive.current = true; void start(); return () => { alive.current = false; gen.current++; }; }, [start]);

  const consume = useCallback(async (q: Qr) => {
    if (consuming.current) return;
    consuming.current = true;
    setView("approved"); onPhase("loading");
    try {
      const res = await fetch("/api/auth/qr/consume", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: q.token, secret: q.secret }), cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.message || "Gagal masuk dengan QR.");
      onPhase("success");
      try { sessionStorage.setItem("gs-login-fresh", "1"); } catch {}
      onDone();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Gagal masuk dengan QR.");
      setView("error"); onPhase("error");
    }
  }, [onDone, onPhase]);

  // Pantau status dari server.
  useEffect(() => {
    if (!qr || (view !== "ready" && view !== "scanned")) return;
    const id = window.setInterval(async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/auth/qr/status?t=${encodeURIComponent(qr.token)}&s=${encodeURIComponent(qr.secret)}`, { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!alive.current || !data.ok) return;
        if (data.status === "scanned" && view !== "scanned") { setView("scanned"); onPhase("typing"); }
        else if (data.status === "approved") void consume(qr);
        else if (data.status === "denied") { setView("denied"); onPhase("error"); }
        else if (data.status === "expired") { setView("expired"); onPhase("error"); }
      } catch { /* jaringan putus sesaat: coba lagi di putaran berikutnya */ }
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [qr, view, consume, onPhase]);

  // Hitung mundur; saat habis, muat ulang otomatis beberapa kali.
  useEffect(() => {
    if (!qr || (view !== "ready" && view !== "scanned")) return;
    const id = window.setInterval(() => {
      const s = Math.ceil((qr.expiresAt - Date.now()) / 1000);
      setLeft(Math.max(0, s));
      if (s <= 0) { setView("expired"); onPhase("error"); }
    }, 1000);
    return () => window.clearInterval(id);
  }, [qr, view, onPhase]);

  useEffect(() => {
    if (view !== "expired" || auto.current >= AUTO_REFRESH_MAX) return;
    const t = window.setTimeout(() => { auto.current++; void start(); }, 900);
    return () => window.clearTimeout(t);
  }, [view, start]);

  const manual = () => { auto.current = 0; void start(); };
  const mm = String(Math.floor(left / 60)), ss = String(left % 60).padStart(2, "0");
  const dim = view !== "ready" && view !== "scanned";

  return (
    <div className="qr-panel">
      <div className="qr-box" data-view={view}>
        {qr ? (
          <svg viewBox={`-4 -4 ${qr.size + 8} ${qr.size + 8}`} role="img" aria-label="Kode QR untuk masuk" shapeRendering="crispEdges" className={dim ? "dim" : ""}>
            <rect x="-4" y="-4" width={qr.size + 8} height={qr.size + 8} fill="#fff" />
            <path d={qr.path} fill="#243228" />
          </svg>
        ) : <div className="qr-skel" />}
        {view === "loading" && <div className="qr-over"><i className="lg-spin dark" /></div>}
        {view === "scanned" && <div className="qr-over soft"><b>📱</b><span>Menunggu persetujuan di HP…</span></div>}
        {view === "approved" && <div className="qr-over"><b className="ok">✓</b><span>Disetujui! Membuka dashboard…</span></div>}
        {view === "denied" && <div className="qr-over"><b className="no">✕</b><span>Ditolak di HP.</span><button type="button" onClick={manual}>Buat QR baru</button></div>}
        {view === "expired" && auto.current >= AUTO_REFRESH_MAX && <div className="qr-over"><b>⏱</b><span>QR kedaluwarsa.</span><button type="button" onClick={manual}>Muat ulang QR</button></div>}
        {view === "error" && <div className="qr-over"><b className="no">!</b><span>{msg || "Terjadi kesalahan."}</span><button type="button" onClick={manual}>Coba lagi</button></div>}
      </div>

      <p className="qr-status" role="status" aria-live="polite">
        {view === "scanned" ? "QR terpindai. Setujui di HP kamu." : view === "ready" ? `Berlaku ${mm}:${ss}` : view === "loading" ? "Menyiapkan QR…" : "\u00A0"}
      </p>

      <ol className="qr-steps">
        <li>Buka <b>kamera HP</b>, arahkan ke kode QR ini.</li>
        <li>Ketuk tautan yang muncul. Masuk di HP bila diminta.</li>
        <li>Tekan <b>Izinkan</b>, halaman ini otomatis masuk.</li>
      </ol>

      <label className="lg-check qr-remember"><input type="checkbox" checked={remember} onChange={(e) => onRememberChange(e.target.checked)} /><i /> Ingat saya 14 hari</label>

      {qr && !qr.reachable && <div className="qr-warn" role="alert">{qr.note}</div>}
      {qr && qr.reachable && <p className="qr-host">HP harus bisa membuka <code>{qr.host}</code></p>}
    </div>
  );
}
