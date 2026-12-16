"use client";

import type { ReactNode } from "react";
import { f, Leaf, rng, useClientOnly } from "./leafkit";

/**
 * Hiasan khusus tiap tema warna (selain "kardus" yang memakai sulur daun di VineHang / LeafBorder):
 *  - samudra : kelp, gelembung, bintang laut, ombak
 *  - lavender: untaian bunga lavender dan kilau bintang
 *  - sakura  : ranting dengan bunga sakura dan kelopak berguguran
 *  - senja   : lampion dan bendera segitiga, matahari terbenam
 * Semua SVG statis & deterministik (rng bertanam), warna lewat variabel CSS di decor.css.
 */
type Pt = [number, number];
export type DecorPalette = string;
/** Tema yang sudah punya hiasan sendiri; tema lain memakai sulur daun (yang warnanya mengikuti tema). */
export const OWN_DECOR = ["samudra", "lavender", "sakura", "senja"];
export const hasOwnDecor = (palette: string) => OWN_DECOR.includes(palette);

function smooth(p: Pt[]): string {
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d;
}
const angleOf = (a: Pt, b: Pt) => (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI;

/* ---------- elemen kecil ---------- */
function Blossom({ x, y, s, rot = 0, c1 = "d2", c2 = "d3" }: { x: number; y: number; s: number; rot?: number; c1?: string; c2?: string }) {
  return (
    <g transform={`translate(${f(x)} ${f(y)}) rotate(${f(rot)})`}>
      {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx={f(s * 0.52)} cy="0" rx={f(s * 0.5)} ry={f(s * 0.36)} transform={`rotate(${i * 72})`} className={i % 2 ? c1 : c2} />)}
      <circle r={f(s * 0.2)} className="d5" />
    </g>
  );
}
function Petal({ x, y, s, a, cls }: { x: number; y: number; s: number; a: number; cls: string }) {
  return <ellipse cx={f(x)} cy={f(y)} rx={f(s)} ry={f(s * 0.55)} transform={`rotate(${f(a)} ${f(x)} ${f(y)})`} className={cls} />;
}
function Spark({ x, y, s, cls }: { x: number; y: number; s: number; cls: string }) {
  const X = f(x), Y = f(y);
  return <path d={`M${X} ${f(y - s)}Q${X} ${Y} ${f(x + s)} ${Y}Q${X} ${Y} ${X} ${f(y + s)}Q${X} ${Y} ${f(x - s)} ${Y}Q${X} ${Y} ${X} ${f(y - s)}Z`} className={cls} />;
}
function Bubble({ x, y, r }: { x: number; y: number; r: number }) {
  return <g><circle cx={f(x)} cy={f(y)} r={f(r)} className="dbub" /><circle cx={f(x - r * 0.35)} cy={f(y - r * 0.35)} r={f(Math.max(1, r * 0.2))} className="d6" /></g>;
}
function Star5({ x, y, R, cls, rot = 0 }: { x: number; y: number; R: number; cls: string; rot?: number }) {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, rr = i % 2 ? R * 0.45 : R; return `${f(x + Math.cos(a) * rr)} ${f(y + Math.sin(a) * rr)}`; });
  return <path d={`M${pts.join("L")}Z`} className={cls} transform={`rotate(${f(rot)} ${f(x)} ${f(y)})`} />;
}
function Lantern({ x, y0, len, s, cls }: { x: number; y0: number; len: number; s: number; cls: string }) {
  const y = y0 + len + s;
  return (
    <g>
      <path d={`M${f(x)} ${f(y0)}L${f(x)} ${f(y - s)}`} className="dst" />
      <rect x={f(x - s * 0.35)} y={f(y - s - 2)} width={f(s * 0.7)} height="4" rx="2" className="d7" />
      <ellipse cx={f(x)} cy={f(y)} rx={f(s * 0.82)} ry={f(s)} className={cls} />
      <path d={`M${f(x - s * 0.3)} ${f(y - s * 0.9)}Q${f(x - s * 0.62)} ${f(y)} ${f(x - s * 0.3)} ${f(y + s * 0.9)}M${f(x + s * 0.3)} ${f(y - s * 0.9)}Q${f(x + s * 0.62)} ${f(y)} ${f(x + s * 0.3)} ${f(y + s * 0.9)}`} className="dline" />
      <rect x={f(x - s * 0.3)} y={f(y + s - 2)} width={f(s * 0.6)} height="4" rx="2" className="d7" />
      <path d={`M${f(x)} ${f(y + s + 2)}L${f(x)} ${f(y + s + 10)}`} className="dst dtn" />
    </g>
  );
}
function LavSpike({ x, y, len, a, leaves = true }: { x: number; y: number; len: number; a: number; leaves?: boolean }) {
  const fl: ReactNode[] = [], m = Math.max(5, Math.round(len / 11));
  for (let i = 0; i < m; i++) {
    const t = 0.3 + (0.7 * i) / m, yy = -len * t, w = 6 * (1 - 0.55 * t) + 1.5, c = ["d3", "d4", "d2"][i % 3];
    fl.push(<ellipse key={`a${i}`} cx={f(-w)} cy={f(yy)} rx="4.2" ry="7" transform={`rotate(-28 ${f(-w)} ${f(yy)})`} className={c} />);
    fl.push(<ellipse key={`b${i}`} cx={f(w)} cy={f(yy - 3)} rx="4.2" ry="7" transform={`rotate(28 ${f(w)} ${f(yy - 3)})`} className={c} />);
  }
  return (
    <g transform={`translate(${f(x)} ${f(y)}) rotate(${f(a)})`}>
      <path d={`M0 0L0 ${f(-len)}`} className="dst" />
      {leaves && <><Leaf x={0} y={-len * 0.08} a={-26} len={len * 0.42} wid={3.2} cls="d7" /><Leaf x={0} y={-len * 0.08} a={26} len={len * 0.38} wid={3.2} cls="d7" /></>}
      {fl}
      <ellipse cx="0" cy={f(-len - 4)} rx="3.6" ry="6.5" className="d4" />
    </g>
  );
}
type StalkProps = { x: number; y: number; len: number; sway: number; dir: 1 | -1; leaf: number; wid?: number; r: () => number; st?: string; cls: string[]; tip?: (end: Pt) => ReactNode };
function Stalk({ x, y, len, sway, dir, leaf, wid = 0.3, r, st = "dst", cls, tip }: StalkProps) {
  const n = Math.max(4, Math.round(len / 16)), ph = r() * 6;
  const pts: Pt[] = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x + sway * Math.sin(t * Math.PI * 1.5 + ph) * t, y + dir * len * t] as Pt; });
  const out: ReactNode[] = [];
  if (leaf > 0) {
    for (let i = 1; i <= n; i++) {
      const t = i / n, p = pts[i], a = angleOf(pts[i - 1], p), s = i % 2 ? 1 : -1, L = leaf * (1 - 0.4 * t) * (0.85 + r() * 0.3);
      out.push(<Leaf key={i} x={p[0]} y={p[1]} a={a + s * (52 + r() * 14)} len={L} wid={L * wid} cls={cls[i % cls.length]} />);
    }
  }
  const end = pts[n];
  return <g><path d={smooth(pts)} className={st} />{out}{tip?.(end)}</g>;
}
function hill(base: number, amp: number, freq: number, ph: number, W: number, H: number, step = 20): string {
  const pts: Pt[] = [];
  for (let x = 0; x <= W + step; x += step) pts.push([x, base + amp * Math.sin(x / freq + ph)]);
  return `${smooth(pts)}L${W + step} ${H}L0 ${H}Z`;
}

/* ---------- Hiasan menggantung (atas dashboard) ---------- */
const HW = 1600, HH = 260;
const anchors = [0, 400, 800, 1200, 1600], sag = 15, top = 3;
const swagPt = (seg: number, t: number): Pt => {
  const x0 = anchors[seg], x1 = anchors[seg + 1], cx = (x0 + x1) / 2, cy = top + sag * 2;
  return [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * top + 2 * (1 - t) * t * cy + t * t * top];
};
const swagAt = (x: number): Pt => { const seg = Math.min(3, Math.floor(x / 400)); return swagPt(seg, Math.min(1, Math.max(0, (x - anchors[seg]) / 400))); };
const swagPath = anchors.slice(0, -1).map((x0, i) => `M${x0} ${top}Q${(x0 + anchors[i + 1]) / 2} ${top + sag * 2} ${anchors[i + 1]} ${top}`).join("");
// [x, panjang, goyang] — tepi kiri/kanan panjang, bagian tengah pendek supaya judul & tombol tidak tertutup
const SPEC: [number, number, number][] = [[26, 200, 14], [150, 34, 5], [250, 38, 5], [350, 32, 4], [470, 42, 5], [610, 34, 4], [730, 60, 6], [905, 44, 5], [1040, 56, 6], [1180, 44, 5], [1290, 52, 5], [1390, 40, 4], [1470, 150, 12], [1530, 112, 10], [1576, 205, 14]];

function hangContent(palette: string): ReactNode {
  const r = rng(palette.length * 31 + palette.charCodeAt(0));
  const el: ReactNode[] = [];
  if (palette === "samudra") {
    const wave = (off: number, amp: number) => smooth(Array.from({ length: 81 }, (_, i) => [i * 20, top + off + amp * Math.sin(i * 0.52 + off)] as Pt));
    el.push(<path key="w1" d={wave(4, 5)} className="dst dsw d2" />, <path key="w2" d={wave(10, 4)} className="dst dtn d3" />);
    SPEC.forEach(([x, len, sway], i) => {
      const y0 = top + 6 + 5 * Math.sin(x * 0.026 + 4);
      el.push(<Stalk key={`k${i}`} x={x} y={y0} len={len} sway={sway * (i % 2 ? 1 : -1)} dir={1} leaf={len > 120 ? 24 : 18} wid={0.24} r={r} st="dst dkelp" cls={["d3", "d2", "d4", "d3"]}
        tip={(e) => (len > 120 ? <Star5 x={e[0]} y={e[1] + 14} R={13} cls="d5" rot={r() * 40 - 20} /> : i % 3 === 0 ? <Bubble x={e[0]} y={e[1] + 9} r={5} /> : null)} />);
    });
    [[70, 120, 4], [110, 90, 3], [95, 175, 5], [1500, 100, 4], [1545, 150, 5], [1510, 190, 3], [300, 70, 3], [880, 78, 4], [1120, 72, 3]].forEach(([x, y, rr], i) => el.push(<Bubble key={`b${i}`} x={x} y={y} r={rr} />));
  } else if (palette === "lavender") {
    el.push(<path key="sw" d={swagPath} className="dst dsw" />);
    for (let seg = 0; seg < 4; seg++) for (let k = 0; k < 12; k++) {
      const t = (k + 0.5) / 12, p = swagPt(seg, t), q = swagPt(seg, Math.min(1, t + 0.02)), s = k % 2 ? 1 : -1;
      el.push(<Leaf key={`l${seg}-${k}`} x={p[0]} y={p[1]} a={angleOf(p, q) + 90 + s * 58} len={11 + r() * 5} wid={3.6} cls="d7" />);
      if (k % 3 === 1) el.push(<Spark key={`s${seg}-${k}`} x={p[0] + (r() - 0.5) * 14} y={p[1] + 16 + r() * 12} s={4 + r() * 3} cls={k % 2 ? "d5" : "d3"} />);
    }
    SPEC.forEach(([x, len], i) => { const p = swagAt(x); el.push(<LavSpike key={`v${i}`} x={x} y={p[1]} len={len + 12} a={180 + (i % 2 ? 5 : -5)} />); });
  } else if (palette === "sakura") {
    const pts: Pt[] = Array.from({ length: 33 }, (_, i) => { const p = swagAt(i * 50); return [p[0], p[1] + 2 + (r() - 0.5) * 6] as Pt; });
    el.push(<path key="br" d={smooth(pts)} className="dbr" />);
    for (let i = 1; i < 32; i++) {
      const p = pts[i];
      if (i % 2 === 0) el.push(<Blossom key={`bl${i}`} x={p[0]} y={p[1] + 5 + r() * 6} s={9 + r() * 4} rot={r() * 72} c1={i % 4 ? "d2" : "d1"} />);
      else el.push(<Leaf key={`lf${i}`} x={p[0]} y={p[1]} a={160 + r() * 40} len={12 + r() * 4} wid={3.6} cls="d7" />);
    }
    SPEC.forEach(([x, len, sway], i) => {
      const p = swagAt(x);
      el.push(<Stalk key={`t${i}`} x={x} y={p[1]} len={len} sway={sway * (i % 2 ? 1 : -1)} dir={1} leaf={0} r={r} st="dbr dtw" cls={["d7"]}
        tip={(e) => <g><Blossom x={e[0]} y={e[1] + 6} s={len > 100 ? 13 : 9} rot={r() * 72} />{len > 100 && <Blossom x={e[0] - 14} y={e[1] - 22} s={9} rot={r() * 72} c1="d1" />}</g>} />);
    });
    for (let i = 0; i < 12; i++) el.push(<Petal key={`p${i}`} x={60 + r() * 1480} y={50 + r() * 190} s={4 + r() * 2.5} a={r() * 180} cls={["d2", "d1", "d3"][i % 3]} />);
  } else {
    // senja
    el.push(<path key="sw" d={swagPath} className="dbr dtw" />);
    for (let seg = 0; seg < 4; seg++) for (let k = 0; k < 13; k++) {
      const t = (k + 0.5) / 13, p = swagPt(seg, t), q = swagPt(seg, Math.min(1, t + 0.02)), rot = angleOf(p, q) - 90;
      el.push(<path key={`f${seg}-${k}`} d="M-9 0L9 0L0 24Z" transform={`translate(${f(p[0])} ${f(p[1])}) rotate(${f(rot)})`} className={["d2", "d4", "d5", "d3"][(k + seg) % 4]} />);
    }
    SPEC.forEach(([x, len], i) => {
      if (len < 40) return;
      const p = swagAt(x);
      el.push(<Lantern key={`ln${i}`} x={x} y0={p[1]} len={(len > 100 ? len - 40 : len * 0.2) + 22} s={len > 100 ? 17 : 10} cls={["d4", "d3", "d2"][i % 3]} />);
    });
  }
  return el;
}

export function HangDecor({ palette, className = "" }: { palette: DecorPalette; className?: string }) {
  const ready = useClientOnly();
  if (!ready) return null;
  return (
    <svg className={`vn dc ${className}`} data-decor={palette} viewBox={`0 0 ${HW} ${HH}`} preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      {hangContent(palette)}
    </svg>
  );
}

/* ---------- Hiasan dasar halaman (login) ---------- */
const BW = 1600, BH = 240;
function baseContent(palette: string): ReactNode {
  const r = rng(palette.length * 17 + palette.charCodeAt(1));
  const el: ReactNode[] = [];
  if (palette === "samudra") {
    el.push(<path key="h1" d={hill(150, 9, 70, 0, BW, BH)} className="d1" />, <path key="h2" d={hill(176, 10, 55, 2, BW, BH)} className="d2" />, <path key="h3" d={hill(204, 9, 48, 4, BW, BH)} className="d3" />);
    for (let i = 0; i < 16; i++) {
      const x = 40 + i * 100 + r() * 50, len = 60 + r() * 60;
      el.push(<Stalk key={`k${i}`} x={x} y={BH} len={len} sway={10 + r() * 8} dir={-1} leaf={18} wid={0.24} r={r} st="dst dkelp" cls={["d4", "d3", "d2"]} />);
    }
    [[220, 110, 5], [240, 80, 4], [700, 120, 4], [1010, 95, 5], [1030, 62, 3], [1400, 105, 5], [1450, 70, 4]].forEach(([x, y, rr], i) => el.push(<Bubble key={`b${i}`} x={x} y={y} r={rr} />));
    el.push(<Star5 key="s1" x={330} y={222} R={16} cls="d5" rot={-12} />, <Star5 key="s2" x={1240} y={226} R={13} cls="d5" rot={18} />);
  } else if (palette === "lavender") {
    el.push(<path key="h1" d={hill(168, 10, 80, 1, BW, BH)} className="d1" />, <path key="h2" d={hill(200, 8, 60, 3, BW, BH)} className="d2" />);
    for (let i = 0; i < 44; i++) {
      const x = 12 + i * 36 + (r() - 0.5) * 20, len = 56 + r() * 66;
      el.push(<LavSpike key={`v${i}`} x={x} y={BH + 2} len={len} a={(r() - 0.5) * 16} leaves={i % 2 === 0} />);
    }
    for (let i = 0; i < 9; i++) el.push(<Spark key={`s${i}`} x={80 + r() * 1440} y={30 + r() * 80} s={4 + r() * 4} cls={i % 2 ? "d5" : "d3"} />);
  } else if (palette === "sakura") {
    el.push(<path key="h1" d={hill(172, 9, 85, 0, BW, BH)} className="d1" />, <path key="h2" d={hill(204, 8, 62, 2, BW, BH)} className="d2" />);
    for (let i = 0; i < 12; i++) {
      const x = 40 + i * 135 + r() * 50, len = 70 + r() * 70;
      el.push(<Stalk key={`t${i}`} x={x} y={BH} len={len} sway={14 + r() * 8} dir={-1} leaf={0} r={r} st="dbr dtw" cls={["d7"]}
        tip={(e) => <g><Blossom x={e[0]} y={e[1] - 4} s={12} rot={r() * 72} /><Blossom x={e[0] + 16} y={e[1] + 26} s={9} rot={r() * 72} c1="d1" /><Leaf x={e[0] - 8} y={e[1] + 40} a={-50} len={14} wid={4} cls="d7" /></g>} />);
    }
    for (let i = 0; i < 22; i++) el.push(<Petal key={`p${i}`} x={30 + r() * 1540} y={20 + r() * 210} s={4 + r() * 3} a={r() * 180} cls={["d2", "d1", "d3"][i % 3]} />);
  } else {
    // senja
    const sx = 1180, sy = 208;
    for (let i = 0; i < 13; i++) { const a = Math.PI + (i / 12) * Math.PI; el.push(<path key={`r${i}`} d={`M${f(sx + Math.cos(a) * 84)} ${f(sy + Math.sin(a) * 84)}L${f(sx + Math.cos(a) * (i % 2 ? 108 : 124))} ${f(sy + Math.sin(a) * (i % 2 ? 108 : 124))}`} className="dst dray" />); }
    el.push(<circle key="sun" cx={sx} cy={sy} r="68" className="d5" />);
    el.push(<path key="h1" d={hill(160, 14, 120, 0, BW, BH)} className="d1" />, <path key="h2" d={hill(186, 12, 90, 2, BW, BH)} className="d2" />, <path key="h3" d={hill(212, 8, 64, 4, BW, BH)} className="d3" />);
    [[300, 64], [350, 44], [420, 78]].forEach(([x, y], i) => el.push(<path key={`bd${i}`} d={`M${x - 11} ${y}Q${x - 5} ${y - 8} ${x} ${y}Q${x + 5} ${y - 8} ${x + 11} ${y}`} className="dst dtn" />));
    el.push(<path key="h4" d={hill(226, 6, 50, 1, BW, BH)} className="d4" />);
  }
  return el;
}

export function BaseDecor({ palette, className = "" }: { palette: DecorPalette; className?: string }) {
  const ready = useClientOnly();
  if (!ready) return null;
  return (
    <svg className={`lf dc ${className}`} data-decor={palette} viewBox={`0 0 ${BW} ${BH}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      {baseContent(palette)}
    </svg>
  );
}
