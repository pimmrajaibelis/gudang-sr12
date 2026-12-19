"use client";

import type { ReactNode } from "react";
import { f, Leaf, rng, useClientOnly } from "./leafkit";

/**
 * Hiasan semak dan daun statis untuk dasar halaman, digambar sebagai SVG dengan warna tema (lihat leaves.css).
 * Deterministik (pseudo-random bertanam), jadi hasilnya sama di server dan browser.
 */
const W = 1600, H = 240;
function Sprig({ x, y, h, bend, leaf, cls, r }: { x: number; y: number; h: number; bend: number; leaf: number; cls: string[]; r: () => number }) {
  const x1 = x + bend * 0.2, y1 = y - h * 0.55, x2 = x + bend, y2 = y - h;
  const P = (t: number) => ({ x: (1 - t) ** 2 * x + 2 * (1 - t) * t * x1 + t * t * x2, y: (1 - t) ** 2 * y + 2 * (1 - t) * t * y1 + t * t * y2 });
  const ang = (t: number) => { const dx = 2 * (1 - t) * (x1 - x) + 2 * t * (x2 - x1), dy = 2 * (1 - t) * (y1 - y) + 2 * t * (y2 - y1); return (Math.atan2(dx, -dy) * 180) / Math.PI; };
  const leaves: ReactNode[] = [];
  const n = 5;
  for (let i = 0; i < n; i++) {
    const t = 0.24 + (i / n) * 0.66, p = P(t), a = ang(t), s = i % 2 ? 1 : -1;
    leaves.push(<Leaf key={i} x={p.x} y={p.y} a={a + s * (48 + r() * 12)} len={leaf * (1 - i * 0.07)} wid={leaf * 0.27} cls={cls[i % cls.length]} />);
  }
  leaves.push(<Leaf key="tip" x={x2} y={y2} a={ang(1)} len={leaf * 0.95} wid={leaf * 0.26} cls={cls[0]} />);
  return (<g><path d={`M${f(x)} ${f(y)}Q${f(x1)} ${f(y1)} ${f(x2)} ${f(y2)}`} className="lf-st" />{leaves}</g>);
}

function Bush({ cls, base, amp, rMin, rMax, seed, step }: { cls: string; base: number; amp: number; rMin: number; rMax: number; seed: number; step: number }) {
  const r = rng(seed); const c: ReactNode[] = [];
  for (let x = -40, i = 0; x < W + 60; x += step * (0.8 + r() * 0.5), i++) {
    const top = base + amp * Math.sin(x / 230 + seed) + amp * 0.6 * Math.sin(x / 83 + seed * 2) + (r() - 0.5) * amp * 0.9;
    const rad = rMin + r() * (rMax - rMin);
    c.push(<circle key={i} cx={f(x)} cy={f(H - top + rad * 0.55)} r={f(rad)} className={cls} />);
  }
  return <g>{c}<rect x="-10" y={f(H - base + amp * 1.8)} width={W + 20} height={base + 20} className={cls} /></g>;
}

function Flower({ x, y, h, r, petal }: { x: number; y: number; h: number; r: () => number; petal: string }) {
  const tx = x + (r() - 0.5) * 20, ty = y - h;
  const ps = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 + r(); return <circle key={i} cx={f(tx + Math.cos(a) * 6.2)} cy={f(ty + Math.sin(a) * 6.2)} r="5.2" className={petal} />; });
  return (<g><path d={`M${f(x)} ${f(y)}Q${f(x + (tx - x) * 0.2)} ${f(y - h * 0.5)} ${f(tx)} ${f(ty)}`} className="lf-st" />{ps}<circle cx={f(tx)} cy={f(ty)} r="3.6" className="lf-f3" /></g>);
}

export default function LeafBorder({ className = "" }: { className?: string }) {
  const ready = useClientOnly();
  const r = rng(7);
  const back: ReactNode[] = [];
  for (let i = 0; i < 12; i++) { const x = 60 + i * 135 + (r() - 0.5) * 60; back.push(<Sprig key={i} x={x} y={H - 40} h={62 + r() * 42} bend={(r() - 0.5) * 44} leaf={34 + r() * 10} cls={["lf-l3", "lf-lt", "lf-l1"]} r={r} />); }
  const flowers: ReactNode[] = [];
  [150, 330, 560, 690, 930, 1120, 1290, 1450].forEach((x, i) => flowers.push(<Flower key={i} x={x + (r() - 0.5) * 30} y={H - 36} h={56 + r() * 34} r={r} petal={i % 2 ? "lf-f2" : "lf-f1"} />));
  // Gerombol daun depan: besar di pojok, kecil di tengah.
  const cl: ReactNode[] = [];
  [[95, 1], [330, 0.62], [640, 0.5], [960, 0.52], [1250, 0.62], [1505, 1]].forEach(([cx, sc], k) => {
    const n = sc > 0.8 ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const spread = sc > 0.8 ? 120 : 90, a = -spread / 2 + (spread / (n - 1)) * i + (r() - 0.5) * 8;
      cl.push(<Leaf key={`${k}-${i}`} x={cx + a * 0.3} y={H - 8} a={a} len={(120 + r() * 40) * sc} wid={(36 + r() * 8) * sc} cls={["lf-l1", "lf-l2", "lf-l3"][(i + k) % 3]} />);
    }
  });
  if (!ready) return null;
  return (
    <svg className={`lf ${className}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <Bush cls="lf-b1" base={112} amp={26} rMin={40} rMax={72} seed={3} step={54} />
      <Bush cls="lf-b2" base={76} amp={20} rMin={34} rMax={58} seed={5} step={46} />
      {back}
      {flowers}
      <Bush cls="lf-b3" base={38} amp={11} rMin={24} rMax={40} seed={9} step={36} />
      {cl}
      <rect x="-10" y={H - 14} width={W + 20} height="16" className="lf-g" />
    </svg>
  );
}
