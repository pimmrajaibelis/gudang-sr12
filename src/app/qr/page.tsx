"use client";

import { useEffect, useState } from "react";
import Mascot, { DEFAULT_SKIN, SKINS, type Pose } from "../../components/Mascot";

type Info = { status: string; requester: { device: string; ip: string | null; at: number }; me: { name: string | null; email: string; role: string } };
type View = "loading" | "invalid" | "ready" | "working" | "approved" | "denied" | "closed";
const ROLE: Record<string, string> = { OWNER: "Owner", ADMIN: "Admin", STAFF: "Staf", CASHIER: "Kasir" };

function ago(ms: number) {
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  return s < 60 ? `${s} detik lalu` : `${Math.round(s / 60)} menit lalu`;
}

/** Halaman di HP (setelah memindai QR): menampilkan perangkat yang meminta masuk dan meminta persetujuan. */
export default function QrApprovePage() {
  const [token, setToken] = useState("");
  const [view, setView] = useState<View>("loading");
  const [info, setInfo] = useState<Info | null>(null);
  const [msg, setMsg] = useState("");
  const [skin, setSkin] = useState(DEFAULT_SKIN);

  useEffect(() => {
    try {
      const t = localStorage.getItem("gudangsync-theme-v1");
      if (t === "dark" || t === "light") document.documentElement.dataset.theme = t;
      const sk = JSON.parse(localStorage.getItem("gudangsync-prefs-v1") || "{}").skin;
      if (SKINS.some((k) => k.id === sk)) setSkin(sk);
    } catch {}
    const t = new URLSearchParams(window.location.search).get("t") ?? "";
    setToken(t);
    if (!t) { setView("invalid"); setMsg("Kode QR tidak lengkap. Pindai ulang QR di layar login."); return; }
    (async () => {
      try {
        const res = await fetch(`/api/auth/qr/info?t=${encodeURIComponent(t)}`, { cache: "no-store" });
        if (res.status === 401) { window.location.href = `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`; return; }
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) { setView("invalid"); setMsg(data.message || "Kode QR tidak valid."); return; }
        setInfo(data as Info);
        if (data.status === "pending" || data.status === "scanned") setView("ready");
        else { setView("closed"); setMsg(data.status === "expired" ? "Kode QR sudah kedaluwarsa. Minta QR baru di layar login." : "Kode QR ini sudah diproses."); }
      } catch { setView("invalid"); setMsg("Tidak dapat menghubungi server."); }
    })();
  }, []);

  async function decide(approve: boolean) {
    setView("working"); setMsg("");
    try {
      const res = await fetch("/api/auth/qr/approve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, approve }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) { setView("closed"); setMsg(data.message || "Gagal memproses permintaan."); return; }
      setView(approve ? "approved" : "denied");
    } catch { setView("ready"); setMsg("Tidak dapat menghubungi server. Coba lagi."); }
  }

  const pose: Pose = view === "approved" ? "celebrate" : view === "denied" || view === "invalid" || view === "closed" ? "warn" : "check";
  const title =
    view === "approved" ? "Berhasil!" : view === "denied" ? "Permintaan ditolak" :
    view === "invalid" || view === "closed" ? "Tidak bisa dilanjutkan" : "Izinkan masuk di perangkat lain?";

  return (
    <main className="qa-page">
      <section className="qa-card">
        <div className="qa-mascot"><Mascot pose={pose} skin={skin} size={132} /></div>
        <h1>{title}</h1>

        {view === "loading" && <p className="qa-sub">Memeriksa permintaan…</p>}

        {(view === "ready" || view === "working") && info && (
          <>
            <p className="qa-sub">Seseorang meminta masuk ke GudangSync memakai akunmu.</p>
            <dl className="qa-info">
              <div><dt>Perangkat</dt><dd>{info.requester.device}</dd></div>
              <div><dt>Alamat IP</dt><dd>{info.requester.ip ?? "-"}</dd></div>
              <div><dt>Diminta</dt><dd>{ago(info.requester.at)}</dd></div>
              <div><dt>Akun</dt><dd>{info.me.name || info.me.email} <small>({ROLE[info.me.role] ?? info.me.role})</small></dd></div>
            </dl>
            <p className="qa-warn">Setujui <b>hanya jika kamu sendiri</b> yang sedang membuka halaman login di perangkat itu. Jangan setujui permintaan dari orang lain.</p>
            {msg && <p className="qa-err" role="alert">{msg}</p>}
            <div className="qa-actions">
              <button type="button" className="primary-btn" disabled={view === "working"} onClick={() => decide(true)}>{view === "working" ? "Memproses…" : "Izinkan"}</button>
              <button type="button" className="qa-deny" disabled={view === "working"} onClick={() => decide(false)}>Tolak</button>
            </div>
          </>
        )}

        {view === "approved" && (
          <>
            <p className="qa-sub">Layar login akan terbuka otomatis dalam beberapa detik. Kamu boleh menutup halaman ini.</p>
            <a className="qa-link" href="/">Ke dashboard di HP</a>
          </>
        )}
        {view === "denied" && <p className="qa-sub">Tidak ada yang masuk. Kamu boleh menutup halaman ini.</p>}
        {(view === "invalid" || view === "closed") && (<><p className="qa-sub">{msg}</p><a className="qa-link" href="/">Ke dashboard</a></>)}
      </section>
    </main>
  );
}
