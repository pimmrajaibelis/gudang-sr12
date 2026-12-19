"use client";

import type { CSSProperties, ReactNode } from "react";
import { f, rng, useClientOnly } from "./leafkit";

/**
 * Hiasan tema Natal: sprite dari sheet + elemen SVG yang digambar sendiri dan beranimasi
 * (lampu kelap-kelip berantai, salju turun, garland pinus, tali candy cane bergerak, lonceng & ornamen berayun,
 * kilau bintang, lentera menyala, asap cerobong). Warna lewat kelas di christmas.css.
 */
type Pt = [number, number];
const XP = "/decor/christmas/";
const XR: Record<string, [number, number]> = {
  "santa-a1": [288, 255],
  "santa-a2": [247, 258],
  "santa-a3": [240, 254],
  "santa-a4": [297, 248],
  "orn-a1": [84, 119],
  "orn-a2": [83, 117],
  "orn-a3": [71, 115],
  "orn-a4": [79, 111],
  "flake-a1": [95, 102],
  "flake-a2": [85, 94],
  "star-a1": [70, 69],
  "star-a2": [74, 75],
  "star-a3": [69, 67],
  "tree-a": [393, 489],
  "bowbell-a": [210, 159],
  "stocking-a": [122, 169],
  "snowman-a": [205, 314],
  "ginger-a": [124, 151],
  "lantern-a": [151, 265],
  "wreath-a": [339, 296],
  "sign-a": [288, 257],
  "caneheart-a": [132, 140],
  "gift-a1": [148, 134],
  "canebow-a": [114, 125],
  "gift-a2": [112, 110],
  "gift-a3": [123, 148],
  "tree-a2": [59, 76],
  "garland-a": [445, 161],
  "banner-a": [444, 157],
  "fence-a": [388, 195],
  "cloud-a": [328, 170],
  "santa-b1": [306, 254],
  "santa-b2": [273, 251],
  "santa-b3": [293, 259],
  "santa-b4": [274, 259],
  "santa-b5": [286, 252],
  "orn-b1": [95, 138],
  "orn-b2": [95, 124],
  "orn-b3": [93, 136],
  "orn-b4": [95, 137],
  "star-b1": [123, 126],
  "star-b2": [59, 64],
  "flake-b1": [91, 110],
  "flake-b2": [92, 117],
  "holly-b": [140, 155],
  "bowbell-b1": [248, 166],
  "bowbell-b2": [186, 154],
  "garland-b": [551, 142],
  "banner-b": [377, 146],
  "lights-b": [387, 117],
  "sign-b": [368, 294],
  "wreath-b": [291, 278],
  "gifts-b": [367, 228],
  "reindeer-b": [197, 266],
  "tree-b1": [187, 255],
  "tree-b2": [141, 181],
  "cane-b2": [79, 153],
  "stocking-b": [107, 144],
  "snow-b1": [306, 134],
  "snow-b2": [262, 67],
  "fence-b": [187, 151],
  "ginger-b": [118, 161],
  "house-b": [203, 184],
  "sparkle-y": [53, 57],
  "sparkle-r": [56, 61],
};
type Anim = { t?: number; d?: number; s?: number };
const av = (a?: Anim, extra: Record<string, string | number> = {}) => ({ "--t": `${a?.t ?? 4.5}s`, "--dl": `${a?.d ?? 0}s`, "--s": a?.s ?? 1, ...extra }) as CSSProperties;

function Xi({ n, x, y, w, c, flip, o }: { n: string; x: number; y: number; w: number; c?: boolean; flip?: boolean; o?: number }) {
  const [rw, rh] = XR[n], h = (w * rh) / rw, X = c ? x - w / 2 : x;
  return <image href={`${XP}${n}.webp`} x={f(X)} y={f(y)} width={f(w)} height={f(h)} opacity={o} transform={flip ? `translate(${f(2 * X + w)} 0) scale(-1 1)` : undefined} preserveAspectRatio="none" />;
}
const xh = (n: string, w: number) => (w * XR[n][1]) / XR[n][0];
const curve = (x0: number, y0: number, x1: number, y1: number, sag: number, n = 40) => {
  const cy = (y0 + y1) / 2 + sag * 2;
  const pt = (t: number): Pt => [(1 - t) * x0 + t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1];
  const tan = (t: number) => { const a = pt(Math.max(0, t - 0.01)), b = pt(Math.min(1, t + 0.01)); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  return { pts: Array.from({ length: n + 1 }, (_, i) => pt(i / n)), pt, tan, at: (x: number) => pt(Math.min(1, Math.max(0, (x - x0) / (x1 - x0))))[1], len: Math.hypot(x1 - x0, y1 - y0) + Math.abs(sag) * 1.4 };
};
type Cv = ReturnType<typeof curve>;
const poly = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${f(p[0])} ${f(p[1])}`).join("");

/* ---------- defs ---------- */
const BULB: Record<string, string> = { r: "#e8363f", y: "#ffc233", g: "#3dbb63", b: "#3b9ee8", w: "#fff0cf" };
export function XmasDefs() {
  return (
    <defs>
      <path id="xn" d="M0 0C3 -3.6 10 -3.6 15 0C10 3.6 3 3.6 0 0Z" />
      {Object.entries(BULB).map(([k, c]) => (
        <radialGradient id={`xg-${k}`} key={k}><stop offset="0" stopColor={c} stopOpacity=".95" /><stop offset=".4" stopColor={c} stopOpacity=".38" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>
      ))}
      <linearGradient id="xsnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#d9e8f6" /></linearGradient>
      <linearGradient id="xrib" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#a8242b" /><stop offset=".25" stopColor="#d93a42" /><stop offset=".5" stopColor="#ef5a60" /><stop offset=".75" stopColor="#d93a42" /><stop offset="1" stopColor="#a8242b" /></linearGradient>
    </defs>
  );
}

/* ---------- elemen animasi kecil ---------- */
const Spark = ({ x, y, s = 1, a, k }: { x: number; y: number; s?: number; a?: Anim; k: string }) => (
  <g key={k} transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}><path d="M0 -10L2.6 -2.6L10 0L2.6 2.6L0 10L-2.6 2.6L-10 0L-2.6 -2.6Z" className="xm-sp xm-tw" style={av({ t: 2.6, ...a })} /></g>
);
/** Pita merah (tali penyambung) dengan simpul — pengganti cincin rantai. */
const Bow = ({ x, y, s = 1, k }: { x: number; y: number; s?: number; k: string }) => (
  <g key={k} transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}>
    <path d="M-1 2L-7 11L-3 10L-1 14Z" className="xm-bt" /><path d="M1 2L7 11L3 10L1 14Z" className="xm-bt" />
    <ellipse cx="-5.5" cy="0" rx="5.6" ry="3.4" transform="rotate(-18 -5.5 0)" className="xm-bl" /><ellipse cx="5.5" cy="0" rx="5.6" ry="3.4" transform="rotate(18 5.5 0)" className="xm-bl" />
    <circle cx="0" cy="0.6" r="2.4" className="xm-bk" />
  </g>
);
/** Gantungan: tali emas + simpul pita di atas, sprite berayun di bawah. */
function Dang({ x, y0, len, n, w, a, k, rib }: { x: number; y0: number; len: number; n: string; w: number; a?: Anim; k: string; rib?: boolean }) {
  return (
    <g key={k} className="xm-sw" style={av({ t: 4.2, ...a })}>
      <path d={`M${f(x)} ${f(y0)}L${f(x)} ${f(y0 + len)}`} className={rib ? "xm-rib" : "xm-th"} />
      <Xi n={n} x={x} y={y0 + len - 2} w={w} c />
      <Bow x={x} y={y0 + 1} s={0.75} k={`${k}b`} />
    </g>
  );
}
const Halo = ({ x, y, r, c, a, k }: { x: number; y: number; r: number; c: string; a?: Anim; k: string }) => <circle key={k} cx={f(x)} cy={f(y)} r={f(r)} fill={`url(#xg-${c})`} className="xm-halo" style={av({ t: 2.4, ...a })} />;

/** Untaian lampu: kabel + bohlam; halo berkedip bergantian (efek lampu berjalan). */
function Lights({ cv, n, sz = 1, seq = "rygb", seed = 1, halo = 1 }: { cv: Cv; n: number; sz?: number; seq?: string; seed?: number; halo?: number }) {
  const r = rng(seed * 31 + 7), el: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, [x, y] = cv.pt(t), c = seq[i % seq.length], col = BULB[c], dl = -(i * 0.32 + r() * 0.1);
    el.push(
      <g key={i} transform={`translate(${f(x)} ${f(y)}) scale(${f(sz)}) rotate(${f(-4 + r() * 8)})`}>
        <Halo x={0} y={12} r={17 * halo} c={c} a={{ t: 2.6, d: dl }} k="h" />
        <rect x="-2.6" y="-1" width="5.2" height="5.4" rx="1.2" className="xm-sock" />
        <path d="M-3.4 4C-7.4 9.6 -6.6 15.6 0 17.6C6.6 15.6 7.4 9.6 3.4 4Z" fill={col} className="xm-bulb" />
        <ellipse cx="-2" cy="9.4" rx="1.3" ry="2.6" className="xm-hl" transform="rotate(14 -2 9.4)" />
      </g>,
    );
  }
  return <g><path d={poly(cv.pts)} className="xm-wire" strokeWidth={f(2 * sz)} />{el}</g>;
}
/** Garland pinus: kerangka tebal + jarum daun, salju, buah merah & bola emas kecil. */
function Pine({ cv, sz = 1, seed = 1, berries = true }: { cv: Cv; sz?: number; seed?: number; berries?: boolean }) {
  const r = rng(seed * 53 + 5), el: ReactNode[] = [], n = Math.max(20, Math.round(cv.len / (6.4 * sz)));
  for (let i = 0; i <= n; i++) {
    const t = i / n, [x, y] = cv.pt(t), a = (cv.tan(t) * 180) / Math.PI;
    for (let s = 0; s < 2; s++) {
      const side = s ? 1 : -1, ang = a + side * (38 + r() * 40), sc = sz * (0.85 + r() * 0.55);
      el.push(<use key={`${i}-${s}`} href="#xn" className={`xm-g${(i + s) % 3}`} transform={`translate(${f(x)} ${f(y)}) rotate(${f(ang)}) scale(${f(sc)})`} />);
    }
    if (i % 5 === 2) el.push(<circle key={`sn${i}`} cx={f(x + (r() - 0.5) * 6 * sz)} cy={f(y - 3 * sz)} r={f(1.4 * sz)} className="xm-snc" />);
    if (berries && i % 9 === 4) for (let b = 0; b < 3; b++) el.push(<circle key={`b${i}-${b}`} cx={f(x + (b - 1) * 3.4 * sz)} cy={f(y + (b % 2) * 3 * sz)} r={f(2.5 * sz)} className="xm-berry" />);
    if (berries && i % 13 === 8) el.push(<g key={`o${i}`}><circle cx={f(x)} cy={f(y + 5 * sz)} r={f(4.8 * sz)} className={i % 2 ? "xm-orn-r" : "xm-orn-g"} /><circle cx={f(x - 1.6 * sz)} cy={f(y + 3.4 * sz)} r={f(1.2 * sz)} className="xm-hl" /></g>);
  }
  return <g><path d={poly(cv.pts)} className="xm-pb" strokeWidth={f(8 * sz)} />{el}</g>;
}
/** Tali candy cane bergaris merah-putih yang bergerak pelan. */
const Candy = ({ cv, sz = 1, k }: { cv: Cv; sz?: number; k: string }) => (
  <g key={k}><path d={poly(cv.pts)} className="xm-co" strokeWidth={f(10 * sz)} /><path d={poly(cv.pts)} className="xm-cw" strokeWidth={f(7 * sz)} /><path d={poly(cv.pts)} className="xm-cr xm-flow" strokeWidth={f(7 * sz)} strokeDasharray={`${f(7 * sz)} ${f(7 * sz)}`} /></g>
);
/** Salju turun: bulir bergoyang + beberapa kepingan sprite yang berputar. */
function Snow({ n, w, h, seed = 1, big = 0 }: { n: number; w: number; h: number; seed?: number; big?: number }) {
  const r = rng(seed * 17 + 3), el: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const x = r() * w, rr = 1.2 + r() * 2.8;
    el.push(<g key={i} transform={`translate(${f(x)} 0)`}><g className="xm-fall" style={av({ t: 9 + r() * 12, d: -r() * 20 }, { "--fh": `${h + 40}px` })}><g className="xm-drift" style={av({ t: 3 + r() * 4, d: -r() * 6 })}><circle r={f(rr)} className="xm-flk" opacity={f(0.55 + r() * 0.4)} /></g></g></g>);
  }
  const names = ["flake-a1", "flake-a2", "flake-b1", "flake-b2"];
  for (let i = 0; i < big; i++) {
    const x = r() * w, ww = 22 + r() * 22, nm = names[i % 4];
    el.push(<g key={`B${i}`} transform={`translate(${f(x)} 0)`}><g className="xm-fall" style={av({ t: 16 + r() * 12, d: -r() * 24 }, { "--fh": `${h + 60}px` })}><g className="xm-drift" style={av({ t: 5 + r() * 4, d: -r() * 6 })}><g className="xm-spin" style={av({ t: 10 + r() * 10 })}><Xi n={nm} x={0} y={0} w={ww} c /></g></g></g></g>);
  }
  return <g>{el}</g>;
}
/** Tudung salju di tepi atas dengan es menjuntai dan kilau. */
function SnowCap({ depth, icicles = 5, seed = 1 }: { depth: (x: number) => number; icicles?: number; seed?: number }) {
  const r = rng(seed * 11 + 2), pts: Pt[] = [];
  for (let x = -20; x <= 1620; x += 40) pts.push([x, Math.max(4, depth(x) * (0.55 + 0.45 * Math.sin(x * 0.021 + seed) ** 2) + (r() - 0.5) * 3)]);
  let d = `M-30 -12L-30 ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) { const [px, py] = pts[i - 1], [qx, qy] = pts[i], mx = (px + qx) / 2; d += `C${f(mx)} ${f(py + 7)} ${f(mx)} ${f(qy + 7)} ${f(qx)} ${f(qy)}`; }
  d += "L1630 -12Z";
  const ic: ReactNode[] = [];
  for (let i = 0; i < icicles; i++) { const x = 80 + (i + r() * 0.8) * (1500 / icicles), by = depth(x) * 0.7 + 3, L = 7 + r() * 11; ic.push(<path key={i} d={`M${f(x - 3)} ${f(by)}L${f(x)} ${f(by + L)}L${f(x + 3)} ${f(by)}Z`} className="xm-ice" />); }
  return <g><path d={d} fill="url(#xsnow)" className="xm-cap" />{ic}</g>;
}
/** Ukuran kedalaman: [kiri, tengah, kanan]. */
const profOf = ([a, m, b]: [number, number, number]) => (x: number): number => {
  const t = (v: number, lo: number, hi: number) => Math.min(1, Math.max(0, (v - lo) / (hi - lo))), k = (u: number) => u * u * (3 - 2 * u);
  return x < 800 ? a + (m - a) * k(t(x, 260, 560)) : m + (b - m) * k(t(x, 1040, 1340));
};
/** Pita kado melintang dengan kilau yang menyapu. */
const Ribbon = ({ x, y, w, h, k, dl = 0 }: { x: number; y: number; w: number; h: number; k: string; dl?: number }) => (
  <g key={k}><rect x={f(x)} y={f(y)} width={f(w)} height={f(h)} fill="url(#xrib)" className="xm-rb" /><rect x={f(x + (w > h ? 0 : w * 0.18))} y={f(y + (w > h ? h * 0.18 : 0))} width={f(w > h ? w : w * 0.12)} height={f(w > h ? h * 0.12 : h)} className="xm-gold" /><rect x={f(x)} y={f(y)} width={f(w)} height={f(h)} className="xm-shine" style={av({ t: 6, d: dl })} /></g>
);

/* ---------- lapisan depan: jalur tipis di padding atas ---------- */
const FRONT: Record<string, { cap: [number, number, number]; seq: string }> = {
  dashboard: { cap: [22, 14, 20], seq: "rygb" }, products: { cap: [20, 14, 26], seq: "ryry" }, outgoing: { cap: [26, 14, 18], seq: "ygyw" }, incoming: { cap: [24, 14, 20], seq: "gwgr" },
  history: { cap: [20, 12, 20], seq: "wbwb" }, finance: { cap: [22, 15, 22], seq: "yryg" }, sync: { cap: [18, 14, 18], seq: "rgrg" }, users: { cap: [24, 14, 24], seq: "rgby" },
};
export function xmasFront(view: string): ReactNode {
  const c = FRONT[view] ?? FRONT.dashboard, cv = curve(0, 17, 1600, 17, 7, 60), el: ReactNode[] = [];
  el.push(<Lights key="l" cv={cv} n={26} sz={0.55} seq={c.seq} seed={view.length} halo={0.55} />);
  el.push(<SnowCap key="cap" depth={profOf(c.cap)} icicles={7} seed={view.length + 2} />);
  [[210, 26], [690, 22], [1010, 28]].forEach(([x, y], i) => el.push(<Spark key={`s${i}`} x={x} y={y} s={0.5} a={{ d: -i * 0.9 }} k={`s${i}`} />));
  return el;
}

/* ---------- lapisan belakang (di bawah kartu): komposisi khas tiap menu ---------- */
export function xmasBack(view: string): ReactNode {
  const el: ReactNode[] = [], E = (n: ReactNode) => el.push(n);
  if (view === "products") {
    const g = curve(720, 14, 1600, 20, 16, 50); E(<Pine key="g" cv={g} sz={0.8} seed={3} />);
    ([["stocking-a", 880, 20, 52], ["stocking-b", 1100, 38, 48], ["stocking-a", 1330, 26, 52], ["cane-b2", 990, 14, 30], ["cane-b2", 1230, 16, 30]] as [string, number, number, number][]).forEach(([n, x, len, w], i) => E(<Dang key={`d${i}`} k={`d${i}`} x={x} y0={g.at(x) + 4} len={len} n={n} w={w} a={{ d: -i * 0.8 }} />));
    E(<g key="bb" className="xm-sw" style={av({ t: 3.6 })}><Xi n="bowbell-b2" x={1530} y={g.at(1530) - 6} w={70} c /></g>);
    E(<Spark key="s1" x={950} y={104} s={0.9} k="s1" />); E(<Spark key="s2" x={1450} y={100} s={0.7} a={{ d: -1 }} k="s2" />);
  } else if (view === "incoming") {
    const g = curve(740, 14, 1600, 18, 14, 50); E(<Pine key="g" cv={g} sz={0.8} seed={6} />);
    ([["gift-a1", 880, 30, 46], ["stocking-b", 1030, 22, 46], ["gift-a3", 1180, 40, 48], ["stocking-a", 1330, 26, 50]] as [string, number, number, number][]).forEach(([n, x, len, w], i) => E(<Dang key={`d${i}`} k={`d${i}`} x={x} y0={g.at(x) + 4} len={len} n={n} w={w} a={{ d: -i * 0.8 }} />));
    E(<g key="sa" className="xm-bob"><Xi n="santa-b3" x={1500} y={-60} w={128} c /></g>);
    E(<Spark key="s1" x={800} y={100} s={0.9} k="s1" />); E(<Spark key="s2" x={1260} y={110} s={0.7} a={{ d: -1.2 }} k="s2" />);
  } else if (view === "outgoing") {
    E(<g key="sa" className="xm-bob"><Xi n="santa-b2" x={1380} y={-66} w={140} c /></g>); E(<g key="re" className="xm-bob" style={av({ d: -1.2 })}><Xi n="reindeer-b" x={1525} y={-62} w={92} c /></g>);
    E(<Dang key="tag" k="tag" x={1060} y0={8} len={30} n="sign-b" w={170} a={{ t: 5.2 }} rib />); E(<Dang key="g1" k="g1" x={850} y0={8} len={40} n="gift-a2" w={44} a={{ d: -1 }} />); E(<Dang key="g2" k="g2" x={1260} y0={8} len={26} n="gift-a1" w={50} a={{ d: -2 }} />);
    E(<Spark key="s1" x={790} y={96} s={0.9} k="s1" />); E(<Spark key="s2" x={1210} y={110} s={0.7} a={{ d: -1.4 }} k="s2" />);
  } else if (view === "history") {
    const g = curve(740, 12, 1600, 18, 14, 50); E(<Pine key="g" cv={g} sz={0.75} seed={5} />);
    E(<g key="l1" className="xm-sw" style={av({ t: 5 })}><Halo x={1010} y={g.at(1010) + 70} r={46} c="y" a={{ t: 3.4 }} k="hl1" /><path d={`M1010 ${f(g.at(1010) + 2)}V${f(g.at(1010) + 22)}`} className="xm-th" /><Xi n="lantern-a" x={1010} y={g.at(1010) + 20} w={58} c /></g>);
    E(<g key="l2" className="xm-sw" style={av({ t: 5.6, d: -2 })}><Halo x={1330} y={g.at(1330) + 64} r={42} c="y" a={{ t: 3, d: -1 }} k="hl2" /><path d={`M1330 ${f(g.at(1330) + 2)}V${f(g.at(1330) + 14)}`} className="xm-th" /><Xi n="lantern-a" x={1330} y={g.at(1330) + 12} w={54} c /></g>);
    ([["star-b2", 880, 34, 30], ["star-a1", 1170, 54, 34], ["orn-a3", 1470, 30, 34]] as [string, number, number, number][]).forEach(([n, x, len, w], i) => E(<Dang key={`d${i}`} k={`d${i}`} x={x} y0={g.at(x) + 4} len={len} n={n} w={w} a={{ d: -i }} />));
    E(<Spark key="s1" x={780} y={110} k="s1" />);
  } else if (view === "finance") {
    const g = curve(700, 12, 1600, 18, 20, 50); E(<Pine key="g" cv={g} sz={0.75} seed={9} berries={false} />);
    ([["orn-b3", 800, 30, 36], ["orn-b3", 950, 56, 40], ["orn-b3", 1120, 26, 34], ["orn-b3", 1290, 48, 40], ["orn-b3", 1450, 30, 36], ["star-b1", 1040, 16, 36], ["star-b1", 1380, 18, 34]] as [string, number, number, number][]).forEach(([n, x, len, w], i) => E(<Dang key={`d${i}`} k={`d${i}`} x={x} y0={g.at(x) + 4} len={len} n={n} w={w} a={{ d: -i * 0.7 }} />));
    E(<g key="bb" className="xm-sw" style={av({ t: 3.8 })}><Xi n="bowbell-b1" x={1560} y={g.at(1560) - 4} w={74} c /></g>); E(<Spark key="s1" x={900} y={116} k="s1" />); E(<Spark key="s2" x={1240} y={120} s={0.8} a={{ d: -1 }} k="s2" />);
  } else if (view === "sync") {
    const a = curve(700, 12, 1600, 130, 10, 50), b = curve(1600, 12, 700, 130, 10, 50); E(<Candy key="a" cv={a} sz={0.9} k="a" />); E(<Candy key="b" cv={b} sz={0.9} k="b" />);
    E(<g key="wr" className="xm-sw" style={av({ t: 6 })}><Xi n="wreath-b" x={1150} y={38} w={96} c /></g>);
    E(<g key="b1" className="xm-sw" style={av({ t: 3.4 })}><Xi n="bowbell-b2" x={730} y={14} w={50} c /></g>); E(<g key="b2" className="xm-sw" style={av({ t: 3.4, d: -1.4 })}><Xi n="bowbell-b2" x={1570} y={14} w={50} c /></g>);
  } else if (view === "users") {
    const g = curve(740, 12, 1600, 14, 14, 50); E(<Pine key="g" cv={g} sz={0.75} seed={4} />);
    ([["santa-a1", 880, 22, 84], ["reindeer-b", 1040, 40, 70], ["santa-b4", 1200, 20, 84], ["ginger-b", 1340, 34, 48], ["snowman-a", 1480, 24, 54]] as [string, number, number, number][]).forEach(([n, x, len, w], i) => E(<Dang key={`d${i}`} k={`d${i}`} x={x} y0={g.at(x) + 4} len={len} n={n} w={w} a={{ d: -i * 0.9 }} rib />));
  } else {
    E(<Spark key="s1" x={1500} y={92} s={0.8} k="s1" />); E(<Spark key="s2" x={1350} y={80} s={0.6} a={{ d: -1 }} k="s2" />);
  }
  return el;
}

/* ---------- komposisi penuh (login / pratinjau tema) ---------- */
export function xmasHangFull(): ReactNode {
  const el: ReactNode[] = [], lc = curve(0, 44, 1600, 44, 14, 80), pc = curve(0, 60, 1600, 60, 16, 80);
  el.push(<Pine key="p" cv={pc} sz={1} seed={2} />);
  el.push(<Lights key="l" cv={lc} n={36} sz={0.85} seq="rygb" seed={3} />);
  el.push(<SnowCap key="cap" depth={profOf([34, 20, 34])} icicles={11} seed={6} />);
  ([["bowbell-a", 90, 100], ["bowbell-b1", 520, 96], ["bowbell-a", 1080, 92], ["bowbell-b1", 1500, 110]] as [string, number, number][]).forEach(([n, x, w], i) => el.push(<g key={`bb${i}`} className="xm-sw" style={av({ t: 3.6, d: -i * 0.9 })}><Xi n={n} x={x} y={pc.at(x) - 14} w={w} c /></g>));
  ([["orn-b1", 220, 40, 40], ["orn-a2", 330, 60, 40], ["star-a2", 410, 26, 34], ["orn-b4", 660, 14, 34], ["orn-a1", 770, 12, 32], ["orn-b2", 880, 10, 32], ["star-b1", 960, 14, 34], ["orn-a4", 1230, 36, 38], ["orn-b3", 1330, 56, 40], ["stocking-a", 1400, 24, 48]] as [string, number, number, number][]).forEach(([n, x, len, w], i) => el.push(<Dang key={`o${i}`} k={`o${i}`} x={x} y0={pc.at(x) + 8} len={len} n={n} w={w} a={{ d: -i * 0.7 }} />));
  [[170, 120], [600, 112], [1160, 120], [1560, 130]].forEach(([x, y], i) => el.push(<Spark key={`sp${i}`} x={x} y={y} s={0.8} a={{ d: -i * 0.8 }} k={`sp${i}`} />));
  return el;
}

/* ---------- dasar halaman login ---------- */
function Twinkle({ x, y, w, h, n, seed }: { x: number; y: number; w: number; h: number; n: number; seed: number }) {
  const r = rng(seed * 9 + 1), cs = "rygb", el: ReactNode[] = [];
  for (let i = 0; i < n; i++) { const yy = 0.2 + r() * 0.6, half = 0.06 + yy * 0.36, xx = 0.5 + (r() * 2 - 1) * half; el.push(<Halo key={i} x={x + xx * w} y={y + yy * h} r={9} c={cs[i % 4]} a={{ t: 2.2, d: -i * 0.37 }} k={`t${i}`} />); }
  return <g>{el}</g>;
}
export function xmasBase(): ReactNode {
  const g = 205, el: ReactNode[] = [], r = rng(77);
  const hill = (y: number, amp: number, seed: number) => { const q = rng(seed); const p: Pt[] = []; for (let x = -40; x <= 1640; x += 80) p.push([x, y - Math.abs(Math.sin(x * 0.006 + seed)) * amp - q() * 6]); let d = `M-40 240L-40 ${f(p[0][1])}`; for (let i = 1; i < p.length; i++) { const [px, py] = p[i - 1], [qx, qy] = p[i], mx = (px + qx) / 2; d += `C${f(mx)} ${f(py)} ${f(mx)} ${f(qy)} ${f(qx)} ${f(qy)}`; } return d + "L1640 240Z"; };
  el.push(<path key="h1" d={hill(168, 34, 2)} className="xm-sg2" />, <path key="h2" d={hill(g, 22, 5)} fill="url(#xsnow)" className="xm-sg1" />);
  const stand = (n: string, x: number, w: number, k: string, flip?: boolean) => <Xi key={k} n={n} x={x} y={g + 8 - xh(n, w)} w={w} c flip={flip} />;
  el.push(stand("tree-a", 150, 150, "t1")); el.push(<Twinkle key="tw1" x={75} y={g + 8 - xh("tree-a", 150)} w={150} h={xh("tree-a", 150) * 0.62} n={11} seed={1} />);
  el.push(stand("snowman-a", 290, 70, "sm")); el.push(stand("fence-a", 400, 120, "fa")); el.push(stand("gift-a3", 470, 38, "gf"));
  el.push(stand("fence-b", 1020, 80, "fb"), stand("tree-b1", 1130, 82, "t2"));
  el.push(<Twinkle key="tw2" x={1089} y={g + 8 - xh("tree-b1", 82)} w={82} h={xh("tree-b1", 82) * 0.7} n={6} seed={2} />);
  el.push(stand("house-b", 1290, 138, "hs")); [0, 1, 2, 3].forEach((i) => el.push(<circle key={`sm${i}`} cx={1321 + i * 2} cy={g - 148} r="6" className="xm-smoke" style={av({ t: 4.4, d: -i * 1.1 })} />));
  el.push(<g key="ln" ><Halo x={1440} y={g - 74} r={46} c="y" a={{ t: 3.2 }} k="hln" />{stand("lantern-a", 1440, 50, "ln")}</g>);
  el.push(stand("ginger-b", 1510, 44, "gb"), stand("gifts-b", 1568, 78, "gs"));
  el.push(<g key="rd" className="xm-bob" style={av({ d: -0.6 })}>{stand("reindeer-b", 48, 56, "rd")}<Halo x={48 + 1} y={g + 8 - xh("reindeer-b", 56) * 0.36} r={11} c="r" a={{ t: 1.8 }} k="rn" /></g>);
  [[340, 170], [560, 190], [900, 186], [1210, 172]].forEach(([x, y], i) => el.push(<Spark key={`sp${i}`} x={x} y={y} s={0.55} a={{ d: -i * 0.8 }} k={`sp${i}`} />));
  void r;
  return el;
}

/* ---------- latar di belakang UI ---------- */
type Spec =
  | { k: "pine"; c: [number, number, number, number, number]; sz?: number; at?: [number, number, string, number][]; seed?: number }
  | { k: "lights"; c: [number, number, number, number, number]; n: number; sz?: number; seq?: string }
  | { k: "candy"; c: [number, number, number, number, number]; sz?: number }
  | { k: "sprite"; n: string; x: number; y: number; w: number; a?: Anim; bob?: boolean }
  | { k: "ribbon"; x: number; y: number; w: number; h: number };
const BD: Record<string, Spec[]> = {
  dashboard: [
    { k: "pine", c: [-40, 170, 1640, 130, 70], sz: 1.25, seed: 1, at: [[330, 24, "orn-b1", 62], [650, 44, "orn-a2", 60], [1010, 22, "orn-b4", 60], [1300, 40, "star-b1", 56]] },
    { k: "sprite", n: "bowbell-b1", x: 820, y: 112, w: 150, a: { t: 3.6 } },
    { k: "lights", c: [-40, 640, 1640, 690, 90], n: 38, sz: 1.5, seq: "rygb" },
    { k: "candy", c: [118, -20, 80, 560, 8], sz: 1.2 }, { k: "sprite", n: "bowbell-a", x: 80, y: 540, w: 100, a: { t: 3.4 } },
    { k: "candy", c: [1490, -20, 1530, 500, 8], sz: 1.2 }, { k: "sprite", n: "lantern-a", x: 1530, y: 490, w: 84, a: { t: 5 } },
  ],
  products: [
    { k: "pine", c: [-40, 120, 1640, 150, 50], sz: 1.2, seed: 2, at: [[260, 50, "stocking-a", 90], [640, 50, "stocking-b", 82], [1020, 46, "stocking-a", 90], [1400, 50, "stocking-b", 82]] },
    { k: "pine", c: [-40, 760, 1640, 760, 80], sz: 1.25, seed: 4, at: [[300, 14, "gift-a2", 78], [800, 32, "canebow-a", 80], [1250, 16, "gift-a3", 80]] },
    { k: "candy", c: [-40, -10, 1640, 840, 0], sz: 1.1 }, { k: "candy", c: [1640, -10, -40, 840, 0], sz: 1.1 },
    { k: "sprite", n: "wreath-b", x: 800, y: 380, w: 190, a: { t: 6 } },
  ],
  incoming: [
    { k: "pine", c: [-40, 130, 1640, 160, 60], sz: 1.2, seed: 6, at: [[300, 60, "gift-a1", 80], [700, 40, "stocking-b", 82], [1100, 60, "gift-a3", 82], [1450, 40, "stocking-a", 88]] },
    { k: "lights", c: [-40, 700, 1640, 690, 80], n: 38, sz: 1.4, seq: "gwgr" },
    { k: "ribbon", x: 1360, y: -10, w: 80, h: 940 },
    { k: "sprite", n: "santa-b3", x: 1480, y: 640, w: 210, bob: true }, { k: "sprite", n: "gifts-b", x: 230, y: 760, w: 260 }, { k: "sprite", n: "snow-b2", x: 800, y: 800, w: 300 },
  ],
  outgoing: [
    { k: "ribbon", x: 1330, y: -10, w: 90, h: 940 }, { k: "ribbon", x: -10, y: 690, w: 1620, h: 80 },
    { k: "sprite", n: "bowbell-b1", x: 1375, y: 610, w: 290, a: { t: 4.2 } },
    { k: "lights", c: [-40, 120, 1640, 150, 70], n: 36, sz: 1.4, seq: "ygyw" },
    { k: "sprite", n: "santa-b2", x: 250, y: 790, w: 190, bob: true }, { k: "sprite", n: "gifts-b", x: 1000, y: 770, w: 250 },
  ],
  history: [
    { k: "pine", c: [-40, 140, 1640, 140, 50], sz: 1.2, seed: 5, at: [[300, 100, "lantern-a", 100], [1100, 104, "lantern-a", 100], [700, 36, "star-a1", 66]] },
    { k: "lights", c: [-40, 540, 1640, 570, 70], n: 38, sz: 1.4, seq: "wbwb" },
    { k: "sprite", n: "tree-b1", x: 1380, y: 640, w: 150 }, { k: "sprite", n: "snow-b1", x: 1360, y: 790, w: 330 },
  ],
  finance: [
    { k: "pine", c: [-40, 160, 1640, 190, 60], sz: 1.2, seed: 9, at: [[220, 46, "orn-b3", 64], [520, 86, "orn-b3", 70], [820, 36, "orn-b3", 62], [1120, 102, "orn-b3", 72], [1420, 50, "orn-b3", 64], [680, 22, "star-b1", 66], [1280, 26, "star-b1", 66]] },
    { k: "pine", c: [-40, 620, 1640, 600, 80], sz: 1.2, seed: 6, at: [[400, 16, "star-b1", 70], [1000, 44, "orn-b3", 70]] },
    { k: "sprite", n: "bowbell-a", x: 1450, y: 540, w: 140, a: { t: 3.8 } },
  ],
  sync: [
    { k: "candy", c: [-40, 80, 1640, 760, 40], sz: 1.3 }, { k: "candy", c: [-40, 760, 1640, 80, 40], sz: 1.3 },
    { k: "sprite", n: "wreath-a", x: 800, y: 270, w: 300, a: { t: 6 } },
    { k: "lights", c: [-40, 440, 1640, 440, 30], n: 36, sz: 1.3, seq: "rgrg" },
  ],
  users: [
    { k: "pine", c: [-40, 150, 1640, 150, 60], sz: 1.2, seed: 4, at: [[300, 66, "santa-a1", 140], [640, 96, "reindeer-b", 120], [980, 66, "santa-b4", 140], [1320, 86, "ginger-b", 90]] },
    { k: "lights", c: [-40, 640, 1640, 650, 80], n: 38, sz: 1.4, seq: "rgby" },
    { k: "sprite", n: "snowman-a", x: 1450, y: 640, w: 120 },
  ],
};
export function ChristmasBackdrop({ view = "dashboard", className = "" }: { view?: string; className?: string }) {
  const ready = useClientOnly();
  if (!ready) return null;
  const el: ReactNode[] = [];
  (BD[view] ?? BD.dashboard).forEach((s, i) => {
    if (s.k === "pine") {
      const cv = curve(...s.c, 70); el.push(<Pine key={`p${i}`} cv={cv} sz={s.sz} seed={s.seed ?? i} />);
      s.at?.forEach(([x, len, n, ww], j) => el.push(<Dang key={`a${i}-${j}`} k={`a${i}-${j}`} x={x} y0={cv.at(x) + 5} len={len} n={n} w={ww} a={{ d: -(i + j) * 0.9 }} rib />));
    } else if (s.k === "lights") el.push(<Lights key={`l${i}`} cv={curve(...s.c, 90)} n={s.n} sz={s.sz} seq={s.seq} seed={i + 2} />);
    else if (s.k === "candy") el.push(<Candy key={`c${i}`} cv={curve(...s.c, 80)} sz={s.sz} k={`c${i}`} />);
    else if (s.k === "ribbon") el.push(<Ribbon key={`r${i}`} x={s.x} y={s.y} w={s.w} h={s.h} k={`r${i}`} dl={-i * 2} />);
    else el.push(<g key={`s${i}`} className={s.bob ? "xm-bob" : "xm-sw"} style={av(s.a)}><Xi n={s.n} x={s.x} y={s.y} w={s.w} c /></g>);
  });
  [[210, 90], [700, 360], [1180, 300], [440, 520], [1350, 780]].forEach(([x, y], i) => el.push(<Spark key={`sp${i}`} x={x} y={y} s={1.2} a={{ d: -i * 0.9 }} k={`sp${i}`} />));
  return (
    <div className={`hw-bd xm-bd ${className}`} aria-hidden="true">
      <svg className="dc" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" focusable="false"><XmasDefs />{el}<Snow n={56} w={1600} h={900} seed={view.length} big={6} /></svg>
    </div>
  );
}
