"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import BrandLogo from "./BrandLogo";
import { createPortal } from "react-dom";
import QrLoginPanel, { type QrPhase } from "./QrLoginPanel";
import { QR_TEASER } from "../lib/qr-teaser";

type Stage = "closed" | "open" | "closing";
const CLOSE_MS = 380; // sama dengan durasi animasi qpIn di qr-pocket.css
const LABEL_W = 380; // lebar resi besar (px), dipakai untuk menghitung skala awal animasi

/**
 * "Kantong Resi": QR masuk terselip setengah di tepi kartu login, seperti resi di plastik paket.
 * Diketuk → resi ditarik keluar dari kantong, membesar ke tengah layar, dan QR login yang sebenarnya
 * (QrLoginPanel) dibuat saat itu juga. Ditutup → resi kembali masuk ke kantong.
 * QR di kantong hanyalah teaser statis (teks "GudangSync"), jadi membuka halaman login tidak memanggil server.
 */
export default function QrPocket({ remember, onRememberChange, onPhase, onDone, disabled = false }: {
  remember: boolean; onRememberChange: (v: boolean) => void; onPhase: (p: QrPhase) => void; onDone: () => void; disabled?: boolean;
}) {
  const [stage, setStage] = useState<Stage>("closed");
  const [from, setFrom] = useState({ dx: 0, dy: 0, s: 0.3 });
  const stageRef = useRef(stage);
  stageRef.current = stage;
  const pocketRef = useRef<HTMLButtonElement>(null);
  const labelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  const openLabel = () => {
    if (disabled || stageRef.current !== "closed") return;
    // Titik awal animasi = posisi kantong di layar, relatif terhadap tengah layar (tempat resi akan berada).
    const r = pocketRef.current?.getBoundingClientRect();
    if (r) setFrom({
      dx: Math.round(r.left + r.width / 2 - window.innerWidth / 2),
      dy: Math.round(r.top + r.height / 2 - window.innerHeight / 2),
      s: Math.max(0.2, Math.min(0.5, r.width / LABEL_W)),
    });
    setStage("open");
  };

  const closeLabel = useCallback(() => {
    if (stageRef.current !== "open") return;
    setStage("closing");
    onPhase("idle"); // maskot kembali tenang
  }, [onPhase]);

  // Setelah animasi tutup selesai, lepas resi dari layar (QR di dalamnya ikut berhenti memantau).
  useEffect(() => {
    if (stage !== "closing") return;
    const t = window.setTimeout(() => setStage("closed"), CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [stage]);

  useEffect(() => {
    if (stage !== "open") return;
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") closeLabel(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [stage, closeLabel]);

  // Fokus: ke tombol tutup saat resi terbuka, kembali ke kantong saat tertutup.
  useEffect(() => {
    if (stage === "open") { wasOpen.current = true; closeRef.current?.focus(); }
    else if (stage === "closed" && wasOpen.current) { wasOpen.current = false; pocketRef.current?.focus(); }
  }, [stage]);

  // Fokus tidak keluar dari dialog selama resi terbuka.
  const trapTab = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Tab") return;
    const items = [...(labelRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), a[href]") ?? [])];
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const { size, path } = QR_TEASER;
  const vars = { "--dx": `${from.dx}px`, "--dy": `${from.dy}px`, "--s": from.s } as CSSProperties;

  return (
    <>
      <button ref={pocketRef} type="button" className="qp-pocket" data-open={stage !== "closed" ? "" : undefined} onClick={openLabel} disabled={disabled}
        aria-haspopup="dialog" aria-expanded={stage === "open"} aria-label="Masuk dengan QR: tarik QR Code untuk dipindai dari HP">
        <span className="qp-back" aria-hidden="true" />
        <span className="qp-slip" aria-hidden="true">
          <svg viewBox={`-2 -2 ${size + 4} ${size + 4}`} shapeRendering="crispEdges"><rect x="-2" y="-2" width={size + 4} height={size + 4} fill="#fffdf8" /><path d={path} fill="#243228" /></svg>
        </span>
        <span className="qp-front" aria-hidden="true"><b>QR Code</b><em>Tarik keluar <i>↗</i></em></span>
      </button>

      {stage !== "closed" && createPortal(
        <div className={`qp-backdrop ${stage}`} onMouseDown={(e) => { if (e.target === e.currentTarget) closeLabel(); }}>
          <section ref={labelRef} className="qp-label" role="dialog" aria-modal="true" aria-labelledby="qp-title" style={vars} onKeyDown={trapTab}>
            <i className="qp-tape a" aria-hidden="true" /><i className="qp-tape b" aria-hidden="true" />
            <button ref={closeRef} type="button" className="qp-close" onClick={closeLabel} aria-label="Tutup QR Code">×</button>
            <div className="qp-inner">
              <header className="qp-head">
                <span className="qp-logo"><BrandLogo src="/brand/mark.png" /></span>
                <div><strong id="qp-title">QR Code</strong><small>GUDANG SR12 · LOGIN QR</small></div>
              </header>
              <div className="qp-perf" aria-hidden="true"><span>✂</span></div>
              <QrLoginPanel remember={remember} onRememberChange={onRememberChange} onPhase={onPhase} onDone={onDone} />
              <div className="qp-bars" aria-hidden="true" />
            </div>
          </section>
        </div>,
        document.body,
      )}
    </>
  );
}
