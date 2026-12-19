"use client";

import type { CSSProperties, ReactElement, ReactNode } from "react";
import { f, Leaf, rng, useClientOnly } from "./leafkit";
import { ValentineBackdrop, ValentineDefs, valentineBack, valentineBase, valentineFront, valentineHangFull } from "./valentine";
import { RamadanBackdrop, RamadanDefs, ramadanBack, ramadanBase, ramadanFront, ramadanHangFull } from "./ramadan";
import { ChristmasBackdrop, XmasDefs, xmasBack, xmasBase, xmasFront, xmasHangFull } from "./christmas";

/**
 * Hiasan khusus tiap tema warna (selain "kardus" yang memakai sulur daun di VineHang / LeafBorder):
 *  - samudra : kelp, gelembung, bintang laut, ombak
 *  - lavender: untaian bunga lavender dan kilau bintang
 *  - sakura  : ranting dengan bunga sakura dan kelopak berguguran
 *  - senja   : lampion dan bendera segitiga, matahari terbenam
 *  - valentine: pita satin bersimpul, bendera hati berkibar, hati melayang, renda; dasar: lengkungan mawar, jembatan, lampu jalan, sepeda
 *  - ramadan: tali arabesque emas-zamrud, bendera pennant berkibar, lentera menyala, bulan & bintang; dasar: masjid, kurma, bedug, ketupat
 *  - christmas: lampu kelap-kelip, garland pinus, lonceng, salju turun; dasar: pohon, boneka salju, rumah jahe
 *  - halloween: tetesan darah, rantai bertabur charm (topeng, tengkorak, pisau), kait & lentera; dasar: kuburan, boneka, genangan darah
 * Semua SVG statis & deterministik (rng bertanam), warna lewat variabel CSS di decor.css.
 */
type Pt = [number, number];
export type DecorPalette = string;
/** Tema yang sudah punya hiasan sendiri; tema lain memakai sulur daun (yang warnanya mengikuti tema). */
export const OWN_DECOR = ["samudra", "lavender", "sakura", "senja", "halloween", "christmas", "lebaran", "valentine"];
/** Tema musiman: dekor per menu (lapisan depan/belakang) + latar di belakang UI. */
export const SEASONAL = ["halloween", "christmas", "lebaran", "valentine"];
export const isSeasonal = (palette: string) => SEASONAL.includes(palette);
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
  } else if (palette === "valentine") {
    return valentineHangFull();
  } else if (palette === "lebaran") {
    return ramadanHangFull();
  } else if (palette === "christmas") {
    return xmasHangFull();
  } else if (palette === "halloween") {
    return halloweenHangFull();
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



/* ---------- Darah prosedural (SVG) yang menetes & jatuh ---------- */
const profOf = ([a, m, b]: [number, number, number]) => (x: number): number => {
  const t = (v: number, lo: number, hi: number) => Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
  const k = (u: number) => u * u * (3 - 2 * u);
  return x < 800 ? a + (m - a) * k(t(x, 260, 560)) : m + (b - m) * k(t(x, 1040, 1340));
};
function BloodDefs() {
  return <defs><linearGradient id="hbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c8202a" /><stop offset="1" stopColor="#8a0c15" /></linearGradient><linearGradient id="hmet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="hm0" /><stop offset="0.5" className="hm1" /><stop offset="1" className="hm2" /></linearGradient></defs>;
}
const Tear = ({ x, y, s = 1, k, style }: { x: number; y: number; s?: number; k?: string; style?: CSSProperties }) => (
  <g key={k} transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}><path d="M0 -8C3 -3 5.5 0.5 5.5 3.6A5.5 5.5 0 0 1 -5.5 3.6C-5.5 0.5 -3 -3 0 -8Z" className="hbl bd-f" style={style} /></g>
);
/** Satu tetesan: batang tumbuh-menyusut + bulir di ujung + (opsional) tetes jatuh. */
function BDrip({ x, y0, L, w, t, dl, s = 1.28, fall = 0, fd = 60 }: { x: number; y0: number; L: number; w: number; t: number; dl: number; s?: number; fall?: number; fd?: number }) {
  const R = w * 0.62, g = L * (s - 1), v = { "--t": `${t}s`, "--dl": `${dl}s`, "--s": s, "--g": g } as CSSProperties;
  return (
    <g>
      <g transform={`translate(${f(x)} ${f(y0)})`}>
        <rect x={f(-w / 2)} y="-3" width={f(w)} height={f(L + 3)} className="hbl bd-r" style={v} />
        <rect x={f(-w / 2 + 2)} y="0" width="2.2" height={f(Math.max(2, L - 4))} rx="1.1" className="hbh bd-r" style={v} />
        <g className="bd-b" style={v}><circle cx="0" cy={f(L)} r={f(R)} className="hbl" /><circle cx={f(-R * 0.35)} cy={f(L - R * 0.3)} r={f(R * 0.25)} className="hbh" /></g>
      </g>
      {fall > 0 && <g transform={`translate(${f(x)} ${f(y0 + L + g + R * 0.4)})`}><g className="bd-f" style={{ ...v, "--fd": `${fd}px` } as CSSProperties}><path d={`M0 -${f(5 * fall)}C${f(2 * fall)} -2 ${f(3.6 * fall)} 0 ${f(3.6 * fall)} ${f(2.4 * fall)}A${f(3.6 * fall)} ${f(3.6 * fall)} 0 0 1 ${f(-3.6 * fall)} ${f(2.4 * fall)}C${f(-3.6 * fall)} 0 ${f(-2 * fall)} -2 0 -${f(5 * fall)}Z`} className="hbl" /></g></g>}
    </g>
  );
}
/** Pita darah di tepi atas dengan banyak tetesan beranimasi. prof(x) = kedalaman maksimum di posisi x. */
function BloodBand({ prof, seed, noFallFrom = 99999, fd = 60 }: { prof: (x: number) => number; seed: number; noFallFrom?: number; fd?: number }) {
  const r = rng(seed), drips: ReactNode[] = [], pts: Pt[] = [];
  const bt = (x: number) => Math.min(15, 4 + prof(x) * 0.09);
  for (let x = -20; x <= 1620; x += 20) pts.push([x, bt(x) + Math.sin(x * 0.045 + seed) * 2.2]);
  const body = `M-30 -14L-30 ${f(pts[0][1])}${smooth(pts).slice(smooth(pts).indexOf("C"))}L1630 -14Z`;
  let i = 0;
  for (let x = 10; x < 1600; x += 22 + r() * 34, i++) {
    const p = prof(x), w = 8 + r() * 9, L = Math.max(2, p * (0.2 + 0.8 * r()) - 3 - w * 0.62);
    const fall = i % 3 === 0 && x < noFallFrom && L > 6 ? 1 : 0;
    drips.push(<BDrip key={i} x={x} y0={bt(x)} L={L} w={w} t={4 + r() * 4} dl={-r() * 8} s={1.18 + r() * 0.22} fall={fall} fd={fd + r() * 30} />);
  }
  return <g><path d={body} className="hbl" /><path d={`M0 ${f(pts[0][1] - 3)}${smooth(pts.map(([x, y]) => [x, y - 3] as Pt)).slice(smooth(pts).indexOf("C"))}`} className="hbs" />{drips}</g>;
}
/** Cipratan darah: gumpalan tak beraturan + titik-titik + satu tetesan yang merambat turun. */
function Splat({ x, y, r, seed, drip = true, o = 1 }: { x: number; y: number; r: number; seed: number; drip?: boolean; o?: number }) {
  const q = rng(seed), n = 14, pts: Pt[] = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, rr = r * (i % 3 === 0 ? 0.95 + q() * 0.5 : 0.55 + q() * 0.3); return [Math.cos(a) * rr, Math.sin(a) * rr] as Pt; });
  const w = [...pts.slice(-2), ...pts, ...pts.slice(0, 3)], d = smooth(w), c0 = d.indexOf("C");
  const dots = Array.from({ length: 9 }, (_, i) => { const a = q() * Math.PI * 2, dd = r * (1.15 + q() * 0.9); return <circle key={i} cx={f(Math.cos(a) * dd)} cy={f(Math.sin(a) * dd)} r={f(r * (0.04 + q() * 0.09))} className="hbl" />; });
  const streaks = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + q(), a0 = r * 0.9, a1 = r * (1.3 + q() * 0.6); return <path key={i} d={`M${f(Math.cos(a) * a0)} ${f(Math.sin(a) * a0)}L${f(Math.cos(a) * a1)} ${f(Math.sin(a) * a1)}`} className="hbstk" strokeWidth={f(r * 0.07)} />; });
  return (
    <g transform={`translate(${f(x)} ${f(y)})`} opacity={o}>
      {streaks}<path d={`M${f(w[2][0])} ${f(w[2][1])}${d.slice(c0)}Z`} className="hbl" />{dots}
      <ellipse cx={f(-r * 0.28)} cy={f(-r * 0.3)} rx={f(r * 0.22)} ry={f(r * 0.1)} className="hbh" transform={`rotate(-25 ${f(-r * 0.28)} ${f(-r * 0.3)})`} />
      {drip && <BDrip x={r * 0.2} y0={r * 0.45} L={r * 0.7} w={Math.max(5, r * 0.2)} t={5.5} dl={-seed % 4} s={1.35} fall={1} fd={r * 1.4 + 30} />}
    </g>
  );
}
/** Genangan darah: bentuk pipih + tetesan jatuh dari atas dengan riak. */
function Pool({ x, y, w, seed, drop = true }: { x: number; y: number; w: number; seed: number; drop?: boolean }) {
  const q = rng(seed), n = 12, h = w * 0.13, pts: Pt[] = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, rr = 0.82 + q() * 0.3; return [Math.cos(a) * (w / 2) * rr, Math.sin(a) * h * rr] as Pt; });
  const ww = [...pts.slice(-2), ...pts, ...pts.slice(0, 3)], d = smooth(ww);
  return (
    <g transform={`translate(${f(x)} ${f(y)})`}>
      <path d={`M${f(ww[2][0])} ${f(ww[2][1])}${d.slice(d.indexOf("C"))}Z`} className="hbl" />
      <ellipse cx={f(-w * 0.14)} cy={f(-h * 0.25)} rx={f(w * 0.2)} ry={f(h * 0.18)} className="hbh" />
      {drop && <><ellipse cx="0" cy="0" rx={f(w * 0.3)} ry={f(h * 0.5)} className="hbrip bd-rip" style={{ "--dl": `${-seed % 3}s` } as CSSProperties} /><g className="bd-d" style={{ "--dl": `${-seed % 3}s`, "--dh": `${f(-60 - w * 0.2)}px` } as CSSProperties}><path d="M0 -8C3 -3 5.5 0.5 5.5 3.6A5.5 5.5 0 0 1 -5.5 3.6C-5.5 0.5 -3 -3 0 -8Z" className="hbl" /></g></>}
    </g>
  );
}
/** Tetes darah jatuh dari satu titik (misalnya ujung pisau / kait). */
const Bleed = ({ x, y, t = 3.2, dl = 0, fd = 70, k }: { x: number; y: number; t?: number; dl?: number; fd?: number; k: string }) => (
  <g key={k} transform={`translate(${f(x)} ${f(y)})`}><g className="bd-f" style={{ "--t": `${t}s`, "--dl": `${dl}s`, "--fd": `${fd}px`, "--s": 1 } as CSSProperties}><path d="M0 -6C2.4 -2.4 4.2 0.4 4.2 2.8A4.2 4.2 0 0 1 -4.2 2.8C-4.2 0.4 -2.4 -2.4 0 -6Z" className="hbl" /></g></g>
);

/* ---------- Halloween (killer): sprite bergambar + rantai yang digambar sendiri ---------- */
const HP = "/decor/halloween/";
/** [lebar, tinggi] asli tiap sprite (untuk menjaga rasio). */
const HR: Record<string, [number, number]> = {
  "drip-a": [443, 160], "sign-paper": [451, 277], "patch": [281, 152], "bandaid": [222, 150], "drip-b": [484, 205], "hook": [133, 378], "eye": [150, 234], "lantern": [152, 311], "head-jason": [299, 346],
  "head-ghost": [297, 359], "head-myers": [321, 340], "head-leather": [271, 358], "bone-a": [107, 103], "bone-b": [118, 87], "bone-c": [108, 181],
  "skull": [110, 103], "skull-b": [145, 140], "skull-c": [110, 120], "skull-x": [174, 169], "star-s": [92, 98], "star-drip": [199, 272],
  "knife-b": [277, 262], "knife": [270, 206], "cleaver": [284, 361], "claw-a": [239, 263], "claw-b": [175, 241], "splat-s": [97, 82],
  "splat-heart": [271, 260], "splat-b": [198, 186], "splat-d": [125, 151], "splat-f": [176, 162], "bandaid-x": [162, 171], "teddy-b": [275, 307],
  "teddy": [245, 278], "cross": [200, 259], "pool": [388, 203], "pool-b": [282, 102], "barbed": [256, 143], "sign-wood": [390, 230], "mask-jason": [226, 214],
};
function Im({ n, x, y, w, flip, c, o }: { n: string; x: number; y: number; w: number; flip?: boolean; c?: boolean; o?: number }) {
  const [rw, rh] = HR[n], h = (w * rh) / rw, X = c ? x - w / 2 : x;
  return <image href={`${HP}${n}.webp`} x={f(X)} y={f(y)} width={f(w)} height={f(h)} opacity={o} transform={flip ? `translate(${f(2 * X + w)} 0) scale(-1 1)` : undefined} preserveAspectRatio="none" />;
}
const imH = (n: string, w: number) => (w * HR[n][1]) / HR[n][0];
/** Rantai detail: cincin (menghadap) bergantian dengan mata rantai menyamping, saling mengait, ada bayangan, kilau & noda darah. */
function Chain({ pts, sz = 1, seed = 1 }: { pts: Pt[]; sz?: number; seed?: number }) {
  const bars: ReactNode[] = [], rings: ReactNode[] = [], pitch = 13 * sz, r = rng(seed * 97 + 13);
  let acc = 0, k = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], seg = Math.hypot(x1 - x0, y1 - y0), a = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
    for (; acc <= seg; acc += pitch, k++) {
      const t = acc / seg, tf = `translate(${f(x0 + (x1 - x0) * t)} ${f(y0 + (y1 - y0) * t)}) rotate(${f(a)}) scale(${f(sz)})`;
      if (k % 2) {
        bars.push(<g key={k} transform={tf}><rect x="-8.5" y="-1.4" width="19" height="5" rx="2.5" className="hl-sh" /><rect x="-9.5" y="-2.5" width="19" height="5" rx="2.5" className="hl-bar" /><path d="M-6.5 -1.1H6.5" className="hl-hi" /></g>);
      } else {
        const stain = r() < 0.22;
        rings.push(
          <g key={k} transform={tf}>
            <ellipse cx="1.2" cy="2.6" rx="10" ry="6" className="hl-sd" />
            <ellipse rx="10" ry="6" className="hl-o" /><ellipse rx="10" ry="6" className="hl-m" />
            <path d="M-7.4 -3.8Q0 -7.3 7.4 -3.8" className="hl-hi" />
            {stain && <circle cx={f(-6 + r() * 12)} cy={f(-3 + r() * 6)} r={f(1.1 + r() * 1.3)} className="hbl" />}
          </g>,
        );
      }
    }
    acc -= seg;
  }
  return <g>{bars}{rings}</g>;
}
/** Penyambung charm ke rantai: cincin di rantai, rantai mungil, cincin di charm. */
function Hang({ x, y0, len, k }: { x: number; y0: number; len: number; k: string }) {
  const ring = (y: number, rr: number, kk: string) => <g key={kk}><circle cx={f(x)} cy={f(y)} r={f(rr)} className="hl-ro" /><circle cx={f(x)} cy={f(y)} r={f(rr)} className="hl-rm" /></g>;
  return <g key={k}>{ring(y0, 3.6, "a")}{len > 8 && <Chain pts={[[x, y0 + 2], [x, y0 + len - 1]]} sz={0.46} seed={Math.round(x)} />}{ring(y0 + len, 3, "b")}</g>;
}
function Padlock({ x, y, s = 1, seed = 1 }: { x: number; y: number; s?: number; seed?: number }) {
  return (
    <g transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}>
      <path d="M-15 -4V-19a15 15 0 0 1 30 0V-4" className="hl-so" /><path d="M-15 -4V-19a15 15 0 0 1 30 0V-4" className="hl-sm" />
      <rect x="-25" y="-6" width="50" height="42" rx="8" className="hl-body" />
      <rect x="-21" y="-2" width="42" height="34" rx="5" className="hl-plate" />
      <path d="M-18 1H18" className="hl-hi" /><circle cx="-18" cy="3" r="1.6" className="hl-riv" /><circle cx="18" cy="3" r="1.6" className="hl-riv" /><circle cx="-18" cy="29" r="1.6" className="hl-riv" /><circle cx="18" cy="29" r="1.6" className="hl-riv" />
      <circle cx="0" cy="12" r="4.6" className="hl-key" /><path d="M-2.6 14L-3.8 25H3.8L2.6 14Z" className="hl-key" />
      <BDrip x={9} y0={36} L={14} w={7} t={5} dl={-seed} s={1.4} fall={1} fd={50} />
    </g>
  );
}
const hTop = 66, hSag = 13;
const hSwag = (x: number): number => { const seg = Math.min(3, Math.floor(x / 400)), t = (x - seg * 400) / 400; return hTop + 4 * hSag * t * (1 - t); };
/** Charm tergantung: tali pendek lalu sprite. */
function Charm({ x, len, n, w, d = 0 }: { x: number; len: number; n: string; w: number; d?: number }) {
  const y0 = hSwag(x);
  return (
    <g className="hsw" style={{ animationDelay: `${d}s` }}>
      <Hang x={x} y0={y0} len={len} k="h" />
      <Im n={n} x={x} y={y0 + len - 3} w={w} c />
    </g>
  );
}
function halloweenHangFull(): ReactNode {
  const el: ReactNode[] = [];
  // pita darah menetes di sepanjang tepi atas: pinggir panjang, tengah pendek supaya judul tidak tertutup
  el.push(<BloodBand key="bb" prof={profOf([170, 56, 150])} seed={7} fd={70} />);
  // rantai
  const pts: Pt[] = [];
  for (let seg = 0; seg < 4; seg++) for (let i = 0; i <= 20; i++) { if (seg && !i) continue; const t = i / 20, x = seg * 400 + 400 * t; pts.push([x, hTop + 4 * hSag * t * (1 - t)]); }
  el.push(<Chain key="chain" pts={pts} sz={0.9} />);
  // charm kecil di tengah, lebih panjang di tepi
  const charms: [number, number, string, number][] = [
    [150, 34, "bone-a", 38], [238, 40, "star-s", 38], [372, 22, "skull", 40], [470, 10, "bone-b", 44], [640, 6, "star-s", 30], [770, 8, "skull", 32],
    [930, 8, "bone-b", 40], [1075, 8, "star-s", 30], [1170, 26, "knife-b", 56], [1262, 40, "skull-b", 44], [1350, 24, "bone-a", 36],
  ];
  charms.forEach(([x, len, n, w], i) => el.push(<Charm key={`c${i}`} x={x} len={len} n={n} w={w} d={(i % 5) * -0.7} />));
  // tepi kiri: kait tukang jagal & bola mata
  el.push(<g key="hk" className="hsw" style={{ animationDelay: "-1.2s" }}><Im n="hook" x={46} y={10} w={64} c /></g>);
  el.push(<Charm key="eye" x={122} len={34} n="eye" w={44} d={-2} />);
  el.push(<Charm key="ghost" x={300} len={16} n="head-ghost" w={46} d={-3} />);
  // tepi kanan: topeng, lentera, pisau
  el.push(<Charm key="jason" x={1440} len={40} n="head-jason" w={84} d={-1.5} />);
  el.push(<Charm key="myers" x={1520} len={40} n="head-myers" w={64} d={-2.6} />);
  el.push(<g key="lt" className="hsw" style={{ animationDelay: "-0.6s" }}><Hang x={1574} y0={4} len={66} k="lt" /><Im n="lantern" x={1574} y={64} w={46} c /></g>);
  el.push(<Im key="cl" n="claw-a" x={1296} y={74} w={54} o={0.9} />, <Splat key="sp" x={262} y={118} r={20} seed={5} />);
  return el;
}


/* ---------- Halloween per menu: tiap menu punya komposisi sendiri ---------- */
export type DecorView = "dashboard" | "products" | "outgoing" | "history" | "finance" | "sync" | "users" | string;
const curve = (x0: number, y0: number, x1: number, y1: number, sag: number, n = 36): { pts: Pt[]; at: (x: number) => number } => {
  const cy = (y0 + y1) / 2 + sag * 2;
  const pt = (t: number): Pt => [(1 - t) * x0 + t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1];
  return { pts: Array.from({ length: n + 1 }, (_, i) => pt(i / n)), at: (x) => pt(Math.min(1, Math.max(0, (x - x0) / (x1 - x0))))[1] };
};
const rope = (x: number, y0: number, y1: number, k: string) => <Hang key={k} k={k} x={x} y0={y0} len={y1 - y0} />;
const Dang = ({ x, y0, len, n, w, d = 0, k }: { x: number; y0: number; len: number; n: string; w: number; d?: number; k: string }) => (
  <g key={k} className="hsw" style={{ animationDelay: `${d}s` }}>{rope(x, y0, y0 + len, `${k}r`)}<Im n={n} x={x} y={y0 + len - 3} w={w} c /></g>
);
const FRONT: Record<string, { b: [number, number, number]; c: [string, number][] }> = {
  dashboard: { b: [38, 30, 34], c: [["bone-a", 24], ["skull", 26], ["star-s", 22], ["skull", 24], ["bone-b", 28], ["star-s", 22], ["skull-b", 28], ["bone-a", 24]] },
  products: { b: [34, 32, 38], c: [["knife-b", 30], ["bone-b", 28], ["skull", 24], ["knife-b", 30], ["star-s", 22], ["bone-a", 24], ["knife-b", 30], ["skull", 24]] },
  incoming: { b: [36, 30, 36], c: [["claw-a", 22], ["bone-a", 24], ["skull", 24], ["star-s", 22], ["bone-b", 28], ["skull-b", 28], ["star-s", 22], ["bone-c", 18]] },
  outgoing: { b: [38, 30, 34], c: [["star-s", 22], ["bone-a", 24], ["star-s", 22], ["skull", 24], ["bone-b", 28], ["star-s", 22], ["skull-b", 28], ["bone-a", 24]] },
  history: { b: [34, 28, 34], c: [["skull", 24], ["bone-c", 18], ["skull-b", 28], ["bone-a", 24], ["skull", 24], ["bone-c", 18], ["skull-b", 28], ["bone-a", 24]] },
  finance: { b: [36, 32, 36], c: [["star-s", 24], ["star-s", 20], ["bone-b", 28], ["star-s", 24], ["star-s", 20], ["bone-a", 24], ["star-s", 24], ["star-s", 20]] },
  sync: { b: [32, 30, 32], c: [["bone-a", 24], ["skull", 24], ["bone-b", 28], ["skull-b", 28], ["bone-a", 24], ["skull", 24], ["bone-b", 28], ["bone-a", 24]] },
  users: { b: [38, 32, 38], c: [["skull-x", 30], ["skull", 24], ["bone-b", 28], ["skull-x", 30], ["skull", 24], ["bone-a", 24], ["skull-x", 30], ["skull", 24]] },
};
/** Lapisan depan: hanya jalur tipis di atas konten (padding atas) supaya tidak menimpa karakter/kartu. */
function halloweenFront(view: string): ReactNode {
  const cfg = FRONT[view] ?? FRONT.dashboard, el: ReactNode[] = [<BloodBand key="bb" prof={profOf(cfg.b)} seed={view.length * 7 + 3} noFallFrom={1150} fd={46} />];
  const sw = curve(0, 22, 1600, 22, 7, 80);
  el.push(<Chain key="ch" pts={sw.pts} sz={0.6} seed={view.length} />);
  cfg.c.forEach(([n, w], i) => { const x = 110 + i * 190 + (i % 2) * 18; el.push(<Dang key={`f${i}`} k={`f${i}`} x={x} y0={sw.at(x)} len={2} n={n} w={Math.min(w, 20)} d={-(i % 5) * 0.8} />); });
  return el;
}
/** Lapisan belakang (di bawah kartu): komposisi khas tiap menu, kebanyakan di sisi kanan yang kosong. */
function halloweenBack(view: string): ReactNode {
  const el: ReactNode[] = [];
  const E = (n: ReactElement) => el.push(n);
  if (view === "products") {
    // toko jagal: kait daging, golok & pisau tergantung, kawat duri
    E(<Im key="bw1" n="barbed" x={700} y={14} w={210} o={0.95} />); E(<Im key="bw2" n="barbed" x={880} y={22} w={210} flip o={0.95} />);
    [[930, 46], [1060, 38], [1190, 56], [1330, 44], [1480, 60]].forEach(([x, w], i) => E(<g key={`hk${i}`} className="hsw" style={{ animationDelay: `${-i * 0.9}s` }}><Im n="hook" x={x} y={-12} w={w} c /></g>));
    E(<Dang key="cl" k="cl" x={1125} y0={34} len={26} n="cleaver" w={72} d={-1} />); E(<Dang key="kn" k="kn" x={1405} y0={34} len={22} n="knife-b" w={62} d={-2} />);
    E(<Bleed key="bl1" k="bl1" x={1100} y={150} t={3.4} dl={-0.5} />); E(<Bleed key="bl2" k="bl2" x={1388} y={118} t={4.1} dl={-1.6} />); E(<Splat key="s1" x={1262} y={104} r={20} seed={11} />); E(<Im key="s2" n="claw-a" x={1530} y={96} w={46} o={0.9} />);
  } else if (view === "incoming") {
    // paket masuk: cakar menjulur dari atas membawa kiriman, label berdarah, lentera
    E(<g key="c1" className="hsw"><Im n="claw-a" x={1390} y={-70} w={96} c /></g>); E(<g key="c2" className="hsw" style={{ animationDelay: "-1.6s" }}><Im n="claw-b" x={1528} y={-64} w={74} c /></g>);
    E(rope(1010, 20, 70, "t1")); E(rope(1120, 20, 70, "t2")); E(<Im key="tag" n="sign-paper" x={1065} y={64} w={190} c />);
    E(<Im key="bd" n="bandaid" x={860} y={34} w={62} c />); E(<Splat key="sh" x={790} y={88} r={22} seed={27} />);
    E(<Dang key="l1" k="l1" x={940} y0={24} len={14} n="lantern" w={34} d={-1} />); E(<Dang key="b1" k="b1" x={1260} y0={24} len={34} n="bone-c" w={26} d={-2} />);
  } else if (view === "outgoing") {
    // paket keluar: label berdarah menggantung, bandaid, killer mengintip dari atas
    E(<Im key="gh" n="head-ghost" x={1400} y={-72} w={140} c />); E(<Im key="le" n="head-leather" x={1530} y={-84} w={120} c />);
    E(rope(1060, 20, 76, "t1")); E(rope(1170, 20, 76, "t2")); E(<Im key="tag" n="sign-paper" x={1115} y={70} w={190} c />);
    E(<Im key="bx1" n="bandaid-x" x={850} y={30} w={58} c />); E(<Im key="bx2" n="bandaid-x" x={1330} y={86} w={46} c />); E(<Splat key="sh" x={784} y={84} r={24} seed={21} />);
    E(<Dang key="b1" k="b1" x={960} y0={24} len={30} n="bone-c" w={26} d={-1} />); E(<Dang key="sk" k="sk" x={1260} y0={24} len={40} n="skull" w={36} d={-2} />);
  } else if (view === "history") {
    // audit: mata mengawasi, lentera, tengkorak & tulang pada rantai
    const sw = curve(740, 22, 1600, 26, 20, 50); E(<Chain key="ch" pts={sw.pts} sz={0.9} />);
    ([[860, 30, "eye", 40], [1180, 58, "eye", 46], [1440, 40, "eye", 40], [1010, 14, "lantern", 46], [1320, 18, "lantern", 46]] as [number, number, string, number][]).forEach(([x, len, n, w], i) => E(<Dang key={`d${i}`} k={`d${i}`} x={x} y0={sw.at(x)} len={len} n={n} w={w} d={-i * 0.8} />));
    ([[930, 12, "bone-c", 22], [1100, 26, "skull", 34], [1250, 14, "bone-a", 30], [1520, 24, "skull-b", 38]] as [number, number, string, number][]).forEach(([x, len, n, w], i) => E(<Dang key={`e${i}`} k={`e${i}`} x={x} y0={sw.at(x)} len={len} n={n} w={w} d={-i * 0.6 - 3} />));
    E(<Im key="c1" n="claw-b" x={1560} y={70} w={44} o={0.9} />);
  } else if (view === "finance") {
    // buku besar berdarah: spanduk jahitan, boneka, bintang berdarah
    const sw = curve(700, 18, 1600, 24, 22, 50); E(<Chain key="ch" pts={sw.pts} sz={0.9} />);
    E(<Dang key="pa" k="pa" x={1010} y0={sw.at(1010)} len={10} n="patch" w={170} d={-1} />); E(<Dang key="te" k="te" x={1340} y0={sw.at(1340)} len={34} n="teddy-b" w={84} d={-2} />);
    ([[800, 18, 44], [1180, 40, 40], [1480, 16, 36], [1590, 30, 30]] as [number, number, number][]).forEach(([x, len, w], i) => E(<Dang key={`st${i}`} k={`st${i}`} x={x} y0={sw.at(x)} len={len} n="star-drip" w={w} d={-i * 0.7} />));
    E(<Im key="bd" n="bandaid" x={1160} y={96} w={70} o={0.95} />); E(<Splat key="sp" x={892} y={106} r={20} seed={31} />);
  } else if (view === "sync") {
    // dua rantai bersilang (⇄) dengan kait dan tengkorak di tengah
    const a = curve(700, 14, 1600, 150, 14, 50), b = curve(1600, 14, 700, 150, 14, 50);
    E(<Chain key="a" pts={a.pts} sz={0.9} />); E(<Chain key="b" pts={b.pts} sz={0.9} />);
    E(<Im key="sk" n="skull-x" x={1150} y={82} w={60} c />);
    E(<g key="h1" className="hsw"><Im n="hook" x={760} y={-12} w={40} c /></g>); E(<g key="h2" className="hsw" style={{ animationDelay: "-2s" }}><Im n="hook" x={1560} y={-12} w={40} c /></g>);
    E(<Dang key="l1" k="l1" x={940} y0={a.at(940)} len={12} n="lantern" w={34} d={-1} />); E(<Dang key="l2" k="l2" x={1370} y0={b.at(1370)} len={12} n="lantern" w={34} d={-2} />);
  } else if (view === "users") {
    // barisan killer menggantung
    const sw = curve(740, 22, 1600, 22, 14, 50); E(<Chain key="ch" pts={sw.pts} sz={0.9} />);
    ([["head-jason", 880, 16, 86], ["head-myers", 1030, 40, 80], ["head-leather", 1180, 14, 74], ["head-ghost", 1330, 34, 72], ["skull-x", 1480, 22, 60]] as [string, number, number, number][]).forEach(([n, x, len, w], i) => E(<Dang key={`k${i}`} k={`k${i}`} x={x} y0={sw.at(x)} len={len} n={n} w={w} d={-i * 0.9} />));
    E(<Im key="cl" n="claw-a" x={1550} y={92} w={40} o={0.9} />);
  } else {
    // dashboard: pinggir kartu hero hampir penuh, jadi hanya tambahan kecil di sisi kanan atas
    E(<Splat key="sp" x={1520} y={104} r={16} seed={41} />);
  }
  return el;
}
function halloweenHang(view: string, layer: "front" | "back"): ReactNode { return layer === "front" ? halloweenFront(view) : halloweenBack(view); }

/* ---------- Latar rantai di belakang UI (di belakang form/kartu) ---------- */
type BC = { c: [number, number, number, number, number]; sz?: number; at?: [number, number, string, number][] };
const BD: Record<string, { ch: BC[]; lock?: [number, number, number]; extra?: [string, number, number, number][] }> = {
  dashboard: { ch: [
    { c: [-40, 170, 1640, 120, 70], at: [[420, 46, "skull", 70], [900, 30, "bone-a", 64], [1190, 56, "head-jason", 116]] },
    { c: [-40, 640, 1640, 700, 90], at: [[300, 60, "eye", 72], [800, 44, "lantern", 70], [1250, 48, "head-myers", 104]] },
    { c: [110, -20, 70, 580, 8], sz: 1.15, at: [[70, 0, "hook", 70]] }, { c: [1490, -20, 1535, 500, 8], sz: 1.15, at: [[1535, 0, "lantern", 80]] }] },
  products: { ch: [
    { c: [-40, -20, 1640, 820, 0], at: [[400, 40, "knife-b", 74], [1180, 30, "bone-a", 60]] }, { c: [1640, -20, -40, 820, 0], at: [[400, 30, "skull", 66], [1200, 40, "cleaver", 90]] },
    { c: [-40, 790, 1640, 790, 80], at: [[300, 10, "hook", 70], [800, 10, "hook", 80], [1300, 10, "hook", 70]] }] , lock: [800, 400, 1.3] },
  incoming: { ch: [
    { c: [-40, 120, 1640, 150, 50], at: [[300, 40, "claw-b", 70], [760, 30, "lantern", 70], [1200, 46, "skull", 64]] },
    { c: [-40, 770, 1640, 740, 70], at: [[360, 40, "head-leather", 110], [1000, 30, "bone-c", 42], [1380, 40, "head-ghost", 110]] },
    { c: [1470, -20, 1470, 560, 10], at: [[1470, 0, "hook", 70]] }], lock: [800, 470, 1.5] },
  outgoing: { ch: [
    { c: [-40, 260, 800, 440, 40] }, { c: [1640, 260, 800, 440, 40] }, { c: [-40, 780, 1640, 740, 70], at: [[260, 50, "head-ghost", 110], [1120, 40, "head-leather", 110]] },
    { c: [-40, 110, 1640, 150, 50], at: [[560, 40, "bone-c", 40], [1000, 40, "skull", 60]] }], lock: [800, 470, 1.7] },
  history: { ch: [
    { c: [-40, 140, 1640, 140, 50], at: [[300, 36, "lantern", 76], [1100, 36, "lantern", 76], [700, 30, "skull-b", 66]] },
    { c: [-40, 520, 1640, 560, 70], at: [[500, 50, "eye", 76], [900, 60, "eye", 84], [1300, 50, "eye", 76], [150, 40, "bone-c", 44]] }] },
  finance: { ch: [
    { c: [-40, 160, 1640, 200, 60], at: [[300, 30, "star-drip", 64], [700, 40, "star-drip", 58], [1200, 30, "star-drip", 64]] },
    { c: [-40, 600, 1640, 580, 80], at: [[400, 20, "patch", 240], [820, 40, "teddy-b", 130], [1320, 30, "star-drip", 60]] }], lock: [1480, 330, 1.2] },
  sync: { ch: [{ c: [-40, 100, 1640, 740, 40] }, { c: [-40, 740, 1640, 100, 40] }, { c: [-40, 420, 1640, 420, 30], at: [[260, 40, "skull", 64], [1340, 40, "skull", 64]] }], lock: [800, 420, 1.9] },
  users: { ch: [
    { c: [-40, 150, 1640, 150, 60], at: [[300, 50, "head-jason", 128], [640, 60, "head-myers", 120], [980, 50, "head-leather", 116], [1320, 60, "head-ghost", 112]] },
    { c: [-40, 660, 1640, 660, 80], at: [[420, 40, "skull-x", 84], [1100, 40, "skull-x", 84], [760, 36, "bone-a", 64]] }] },
};
export function HalloweenBackdrop({ view = "dashboard", className = "" }: { view?: string; className?: string }) {
  const ready = useClientOnly();
  if (!ready) return null;
  const cfg = BD[view] ?? BD.dashboard, el: ReactNode[] = [];
  cfg.ch.forEach((b, i) => {
    const cv = curve(b.c[0], b.c[1], b.c[2], b.c[3], b.c[4], 70);
    el.push(<Chain key={`c${i}`} pts={cv.pts} sz={b.sz ?? 1.35} seed={i + view.length} />);
    b.at?.forEach(([x, len, n, w], j) => {
      const y0 = cv.at(x); const inline = n === "hook";
      el.push(inline ? <g key={`a${i}-${j}`} className="hsw" style={{ animationDelay: `${-j * 1.1}s` }}><Im n={n} x={x} y={y0 - 4} w={w} c /></g> : <Dang key={`a${i}-${j}`} k={`a${i}-${j}`} x={x} y0={y0} len={len} n={n} w={w} d={-(i + j) * 0.9} />);
    });
  });
  if (cfg.lock) el.push(<g key="lock" className="hsw"><Padlock x={cfg.lock[0]} y={cfg.lock[1]} s={cfg.lock[2]} seed={view.length} /></g>);
  return (
    <div className={`hw-bd ${className}`} aria-hidden="true">
      <svg className="dc" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" focusable="false"><BloodDefs />{el}</svg>
    </div>
  );
}

export function HangDecor({ palette, className = "", view, layer }: { palette: DecorPalette; className?: string; view?: DecorView; layer?: "front" | "back" }) {
  const ready = useClientOnly();
  if (!ready) return null;
  return (
    <svg className={`vn dc ${className}`} data-decor={palette} viewBox={`0 0 ${HW} ${HH}`} preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      {palette === "halloween" && <BloodDefs />}
      {palette === "christmas" && <XmasDefs />}
      {palette === "lebaran" && <RamadanDefs />}
      {palette === "valentine" && <ValentineDefs />}
      {palette === "valentine" && layer ? (layer === "front" ? valentineFront(view ?? "dashboard") : valentineBack(view ?? "dashboard")) : palette === "lebaran" && layer ? (layer === "front" ? ramadanFront(view ?? "dashboard") : ramadanBack(view ?? "dashboard")) : palette === "christmas" && layer ? (layer === "front" ? xmasFront(view ?? "dashboard") : xmasBack(view ?? "dashboard")) : palette === "halloween" && layer ? halloweenHang(view ?? "dashboard", layer) : hangContent(palette)}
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
  } else if (palette === "valentine") {
    return valentineBase();
  } else if (palette === "lebaran") {
    return ramadanBase();
  } else if (palette === "christmas") {
    return xmasBase();
  } else if (palette === "halloween") {
    return halloweenBase();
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


function halloweenBase(): ReactNode {
  const el: ReactNode[] = [];
  const g = 206;
  el.push(<path key="h1" d={hill(168, 8, 90, 1, BW, BH)} className="d1" />, <path key="h2" d={hill(g - 6, 7, 64, 3, BW, BH)} className="d2" />);
  const stand = (n: string, x: number, w: number, k: string, flip?: boolean) => <Im key={k} n={n} x={x} y={g + 6 - imH(n, w)} w={w} c flip={flip} />;
  el.push(<Pool key="p1" x={690} y={g + 8} w={250} seed={3} />, <Pool key="p2" x={1125} y={g + 6} w={230} seed={8} />);
  el.push(stand("teddy-b", 92, 110, "t"), stand("skull-b", 232, 62, "s1"), stand("bone-b", 318, 52, "b1"), stand("skull-c", 392, 42, "s2"));
  el.push(stand("barbed", 960, 170, "bw"), stand("eye", 1170, 52, "ey"), stand("cross", 1332, 112, "cr"), stand("lantern", 1450, 54, "lt"), stand("skull", 1522, 48, "s3"), stand("bone-a", 1566, 36, "b2"));
  el.push(<Splat key="sp1" x={520} y={186} r={14} seed={17} drip={false} />);
  return el;
}

export function BaseDecor({ palette, className = "" }: { palette: DecorPalette; className?: string }) {
  const ready = useClientOnly();
  if (!ready) return null;
  return (
    <svg className={`lf dc ${className}`} data-decor={palette} viewBox={`0 0 ${BW} ${BH}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      {palette === "halloween" && <BloodDefs />}
      {palette === "christmas" && <XmasDefs />}
      {palette === "lebaran" && <RamadanDefs />}
      {palette === "valentine" && <ValentineDefs />}
      {baseContent(palette)}
    </svg>
  );
}

/** Latar rantai / garland di belakang UI untuk tema musiman. */
export function SeasonBackdrop({ palette, view }: { palette: string; view: string }) {
  return palette === "valentine" ? <ValentineBackdrop view={view} /> : palette === "lebaran" ? <RamadanBackdrop view={view} /> : palette === "christmas" ? <ChristmasBackdrop view={view} /> : palette === "halloween" ? <HalloweenBackdrop view={view} /> : null;
}
