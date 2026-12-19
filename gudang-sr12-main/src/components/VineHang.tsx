"use client";

import type { ReactNode } from "react";
import { f, Leaf, rng, useClientOnly } from "./leafkit";

/**
 * Sulur menjuntai statis (tali sulur + helai daun + tendril + buah/bunga kecil) untuk tepi atas halaman.
 * Warna pastel agar tidak mengganggu konten; deterministik sehingga sama di server dan browser.
 */
const W = 1600, H = 260;
type Pt = [number, number];

/** Kurva halus (Catmull-Rom -> Bezier) melewati semua titik. */
function smooth(p: Pt[]): string {
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d;
}
const angleOf = (a: Pt, b: Pt) => (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI; // 0 = ke atas, 180 = ke bawah

function Curl({ x, y, s }: { x: number; y: number; s: number }) {
  return <path d={`M${f(x)} ${f(y)}c${f(s * 9)} -4 ${f(s * 18)} 5 ${f(s * 11)} 14c${f(s * -3)} 6 ${f(s * -12)} 4 ${f(s * -9)} -3`} className="lf-st lf-tn" />;
}

function Berry({ x, y, r, big }: { x: number; y: number; r: () => number; big?: boolean }) {
  const c = ["lf-f1", "lf-f2", "lf-f1"][Math.floor(r() * 3)];
  if (big) {
    const ps = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 + r(); return <circle key={i} cx={f(x + Math.cos(a) * 6)} cy={f(y + Math.sin(a) * 6)} r="5" className={c} />; });
    return <g>{ps}<circle cx={f(x)} cy={f(y)} r="3.4" className="lf-f3" /></g>;
  }
  return <g><circle cx={f(x)} cy={f(y)} r="5" className={c} /><circle cx={f(x - 6)} cy={f(y + 6)} r="3.6" className="lf-f1" /><circle cx={f(x + 5)} cy={f(y + 8)} r="3.2" className="lf-f2" /></g>;
}

/** Satu juntaian sulur dari (x,y) ke bawah. */
function Strand({ x, y, len, sway, leaf, r, tip }: { x: number; y: number; len: number; sway: number; leaf: number; r: () => number; tip?: "berry" | "flower" | "none" }) {
  const n = Math.max(4, Math.round(len / 16)), ph = r() * 6;
  const pts: Pt[] = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x + sway * Math.sin(t * Math.PI * 1.5 + ph) * t, y + len * t] as Pt; });
  const leaves: ReactNode[] = [];
  const cls = ["lf-l1", "lf-l2", "lf-l3", "lf-lt"];
  for (let i = 1; i <= n; i++) {
    const t = i / n, p = pts[i], a = angleOf(pts[i - 1], p), s = i % 2 ? 1 : -1;
    const L = leaf * (1 - 0.42 * t) * (0.85 + r() * 0.3);
    leaves.push(<Leaf key={i} x={p[0]} y={p[1]} a={a + s * (52 + r() * 14)} len={L} wid={L * 0.34} cls={cls[(i + Math.floor(r() * 2)) % cls.length]} />);
    if (i % 4 === 2 && t < 0.85) leaves.push(<Curl key={`c${i}`} x={p[0]} y={p[1]} s={-s} />);
  }
  const end = pts[n];
  leaves.push(<Leaf key="tip" x={end[0]} y={end[1]} a={angleOf(pts[n - 1], end)} len={leaf * 0.7} wid={leaf * 0.24} cls="lf-l2" />);
  return (
    <g>
      <path d={smooth(pts)} className="lf-st" />
      {leaves}
      {tip === "berry" && <Berry x={end[0] + 2} y={end[1] + leaf * 0.5} r={r} />}
      {tip === "flower" && <Berry x={end[0]} y={end[1] + leaf * 0.55} r={r} big />}
    </g>
  );
}

export default function VineHang({ className = "" }: { className?: string }) {
  const ready = useClientOnly();
  const r = rng(11);
  const anchors = [0, 400, 800, 1200, 1600], sag = 15, top = 3;
  const swagPt = (seg: number, t: number): Pt => {
    const x0 = anchors[seg], x1 = anchors[seg + 1], cx = (x0 + x1) / 2, cy = top + sag * 2;
    return [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * top + 2 * (1 - t) * t * cy + t * t * top];
  };
  const swagPath = anchors.slice(0, -1).map((x0, i) => `M${x0} ${top}Q${(x0 + anchors[i + 1]) / 2} ${top + sag * 2} ${anchors[i + 1]} ${top}`).join("");
  const swagLeaves: ReactNode[] = [];
  for (let seg = 0; seg < 4; seg++) {
    for (let k = 0; k < 14; k++) {
      const t = (k + 0.5) / 14, p = swagPt(seg, t), q = swagPt(seg, Math.min(1, t + 0.02)), s = k % 2 ? 1 : -1;
      const a = angleOf(p, q);
      swagLeaves.push(<Leaf key={`${seg}-${k}`} x={p[0]} y={p[1]} a={a + 90 + s * 55 + (r() - 0.5) * 20} len={17 + r() * 9} wid={6.5 + r() * 2.5} cls={["lf-l1", "lf-l3", "lf-l2"][(k + seg) % 3]} />);
    }
  }
  const strands: ReactNode[] = [];
  const spec: [number, number, number, "berry" | "flower" | "none"][] = [
    // [x, panjang, goyang, ujung] — hanya tepi kiri/kanan yang panjang (ruangnya kosong); bagian tengah pendek
    // agar judul halaman dan tombol di bawah header tidak tertutup.
    [26, 200, 14, "flower"], [150, 34, 5, "none"], [250, 38, 5, "berry"], [350, 32, 4, "none"],
    [470, 42, 5, "flower"], [610, 34, 4, "none"], [730, 60, 6, "berry"], [905, 44, 5, "none"], [1040, 56, 6, "berry"],
    [1180, 44, 5, "none"], [1290, 52, 5, "flower"], [1390, 40, 4, "none"], [1470, 150, 12, "berry"], [1530, 112, 10, "none"], [1576, 205, 14, "flower"],
  ];
  spec.forEach(([x, len, sway, tip], i) => {
    const seg = Math.min(3, Math.floor(x / 400)), t = (x - anchors[seg]) / 400, y0 = swagPt(seg, Math.min(1, Math.max(0, t)))[1];
    strands.push(<Strand key={i} x={x} y={y0} len={len} sway={sway * (i % 2 ? 1 : -1)} leaf={len > 120 ? 30 : 24} r={r} tip={tip} />);
  });
  if (!ready) return null;
  return (
    <svg className={`vn ${className}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      {strands}
      <path d={swagPath} className="lf-st lf-sw" />
      {swagLeaves}
    </svg>
  );
}
