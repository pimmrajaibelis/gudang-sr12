"use client";

import type { CSSProperties, ReactNode } from "react";
import { f, rng, useClientOnly } from "./leafkit";

/**
 * Hiasan tema Ramadan: sprite dari sheet (ketupat, lentera, bulan, masjid, bedug, plakat) + elemen SVG yang digambar sendiri
 * dan beranimasi (tali arabesque emas-zamrud dengan medali bintang, bendera pennant berkibar, lampu kelap-kelip,
 * lentera menyala, bintang berkedip, awan melayang, debu emas, skyline masjid dengan jendela berpendar, uap teko).
 * Warna lewat kelas di ramadan.css.
 */
type Pt = [number, number];
const MP = "/decor/ramadan/";
const MR: Record<string, [number, number]> = {
  "ket-lantern": [248, 356], "ket-cheer": [234, 331], "ket-quran": [235, 331], "ket-pray": [220, 328],
  "ketb-lantern": [245, 346], "ketb-cheer": [229, 333], "ketb-star": [232, 336], "ketb-quran": [216, 351],
  "lantern-a": [114, 354], "lantern-b": [95, 264], "lantern-c": [106, 303], "lantern-d": [125, 325], "lantern-e": [128, 345], "lantern-f": [105, 303],
  moon: [268, 305], "moon-b": [212, 278], "mosque-b": [514, 345], sign: [565, 346], "sign-b": [483, 330],
  bedug: [372, 333], "bedug-b": [294, 290], quran: [325, 266], "quran-b": [239, 160], "tasbih-b": [209, 185],
  palm: [217, 318], flowers: [175, 101], flowers2: [250, 148], "dates-b": [206, 176], "teapot-b": [244, 238],
  "cloud-a": [140, 85], "cloud-b": [147, 100], window: [356, 290], "star-a": [77, 72], "star-c": [56, 54], "star-e": [61, 59],
};
type Anim = { t?: number; d?: number; s?: number };
const av = (a?: Anim, extra: Record<string, string | number> = {}) => ({ "--t": `${a?.t ?? 4.5}s`, "--dl": `${a?.d ?? 0}s`, "--s": a?.s ?? 1, ...extra }) as CSSProperties;

function Mi({ n, x, y, w, c, flip, o }: { n: string; x: number; y: number; w: number; c?: boolean; flip?: boolean; o?: number }) {
  const [rw, rh] = MR[n], h = (w * rh) / rw, X = c ? x - w / 2 : x;
  return <image href={`${MP}${n}.webp`} x={f(X)} y={f(y)} width={f(w)} height={f(h)} opacity={o} transform={flip ? `translate(${f(2 * X + w)} 0) scale(-1 1)` : undefined} preserveAspectRatio="none" />;
}
const mh = (n: string, w: number) => (w * MR[n][1]) / MR[n][0];
const curve = (x0: number, y0: number, x1: number, y1: number, sag: number, n = 40) => {
  const cy = (y0 + y1) / 2 + sag * 2;
  const pt = (t: number): Pt => [(1 - t) * x0 + t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1];
  const tan = (t: number) => { const a = pt(Math.max(0, t - 0.01)), b = pt(Math.min(1, t + 0.01)); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  return { pts: Array.from({ length: n + 1 }, (_, i) => pt(i / n)), pt, tan, at: (x: number) => pt(Math.min(1, Math.max(0, (x - x0) / (x1 - x0))))[1], len: Math.hypot(x1 - x0, y1 - y0) + Math.abs(sag) * 1.4 };
};
type Cv = ReturnType<typeof curve>;
const poly = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${f(p[0])} ${f(p[1])}`).join("");

/* ---------- defs ---------- */
const GLOW: Record<string, string> = { y: "#ffc94a", w: "#fff3cf", g: "#47c98f", o: "#ff9a3c" };
export function RamadanDefs() {
  return (
    <defs>
      {Object.entries(GLOW).map(([k, c]) => (
        <radialGradient id={`rg-${k}`} key={k}><stop offset="0" stopColor={c} stopOpacity=".95" /><stop offset=".4" stopColor={c} stopOpacity=".36" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>
      ))}
      <linearGradient id="rgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe28a" /><stop offset="1" stopColor="#d49a2a" /></linearGradient>
    </defs>
  );
}

/* ---------- elemen animasi kecil ---------- */
const Spark = ({ x, y, s = 1, a, k }: { x: number; y: number; s?: number; a?: Anim; k: string }) => (
  <g key={k} transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}><path d="M0 -10L2.6 -2.6L10 0L2.6 2.6L0 10L-2.6 2.6L-10 0L-2.6 -2.6Z" className="rm-sp rm-tw" style={av({ t: 2.8, ...a })} /></g>
);
const Halo = ({ x, y, r, c, a, k }: { x: number; y: number; r: number; c: string; a?: Anim; k: string }) => <circle key={k} cx={f(x)} cy={f(y)} r={f(r)} fill={`url(#rg-${c})`} className="rm-halo" style={av({ t: 2.8, ...a })} />;
/** Bulan sabit kecil emas. */
const Cres = ({ x, y, s = 1, k, c = "rm-gd" }: { x: number; y: number; s?: number; k: string; c?: string }) => (
  <path key={k} d="M1.5 -4.8A5 5 0 1 0 4.2 2.8A4 4 0 1 1 1.5 -4.8Z" transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`} className={c} />
);
/** Kait emas kecil di titik gantung (pengganti simpul). */
const Finial = ({ x, y, s = 1, k }: { x: number; y: number; s?: number; k: string }) => (
  <g key={k} transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}><circle r="3.6" className="rm-gd" /><circle r="1.5" className="rm-em" /><path d="M-2 3.4L0 8L2 3.4Z" className="rm-gd" /></g>
);
/** Gantungan: tali emas + kait, sprite berayun di bawah. `self` = sprite sudah membawa rantainya sendiri (lentera). */
function Dang({ x, y0, len, n, w, a, k, rib, self }: { x: number; y0: number; len: number; n: string; w: number; a?: Anim; k: string; rib?: boolean; self?: boolean }) {
  return (
    <g key={k} className="rm-sw" style={av({ t: 4.4, ...a })}>
      {!self && <path d={`M${f(x)} ${f(y0)}L${f(x)} ${f(y0 + len)}`} className={rib ? "rm-rib" : "rm-th"} />}
      <Mi n={n} x={x} y={y0 + len - (self ? 0 : 2)} w={w} c />
      <Finial x={x} y={y0 + 1} s={0.7} k={`${k}f`} />
    </g>
  );
}
/** Lentera yang menyala: halo berdenyut di belakang sprite yang berayun. */
function Lant({ n, x, y0, w, a, k, c = "y" }: { n: string; x: number; y0: number; w: number; a?: Anim; k: string; c?: string }) {
  const h = mh(n, w);
  return (
    <g key={k} className="rm-sw" style={av({ t: 5, ...a })}>
      <Halo x={x} y={y0 + h * 0.68} r={w * 0.95} c={c} a={{ t: 3.2, d: a?.d }} k={`${k}h`} />
      <Mi n={n} x={x} y={y0} w={w} c />
    </g>
  );
}

/** Tali arabesque: untaian zamrud berlilit emas yang mengalir + medali bintang segi-8 yang berputar pelan. */
function Rope({ cv, sz = 1, seed = 1, med = 1 }: { cv: Cv; sz?: number; seed?: number; med?: boolean | number }) {
  const r = rng(seed * 29 + 3), el: ReactNode[] = [];
  const step = 118 * sz, n = Math.max(2, Math.round(cv.len / step));
  if (med) for (let i = 0; i <= n; i++) {
    const t = i / n, [x, y] = cv.pt(t), big = i % 2 === 0, s = sz * (big ? 1.15 : 0.7);
    el.push(
      <g key={`m${i}`} transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}>
        <g className="rm-spin" style={av({ t: 26 + r() * 14 })}>
          <rect x="-7" y="-7" width="14" height="14" className="rm-ms" /><rect x="-7" y="-7" width="14" height="14" transform="rotate(45)" className="rm-ms" />
        </g>
        <circle r="3.4" className="rm-em" /><circle r="1.4" className="rm-gl" />
      </g>,
    );
    if (big && i < n) { const [qx, qy] = cv.pt((i + 0.5) / n); el.push(<Cres key={`c${i}`} x={qx} y={qy + 7 * sz} s={0.9 * sz} k={`c${i}`} />); }
  }
  return (
    <g>
      <path d={poly(cv.pts)} className="rm-rb" strokeWidth={f(8 * sz)} />
      <path d={poly(cv.pts)} className="rm-rg rm-flow" strokeWidth={f(4.2 * sz)} strokeDasharray={`${f(7 * sz)} ${f(6 * sz)}`} />
      <path d={poly(cv.pts)} className="rm-rl" strokeWidth={f(1 * sz)} />
      {el}
    </g>
  );
}
/** Bendera pennant (zamrud berhias bulan sabit / krem berhias berlian) yang berkibar bergantian. */
function Flags({ cv, n, sz = 1, seed = 1 }: { cv: Cv; n: number; sz?: number; seed?: number }) {
  const r = rng(seed * 41 + 9), el: ReactNode[] = [];
  const w = 26 * sz, h = 34 * sz;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, [x, y] = cv.pt(t), a = (cv.tan(t) * 180) / Math.PI, em = i % 2 === 0;
    el.push(
      <g key={i} transform={`translate(${f(x)} ${f(y)}) rotate(${f(a)})`}>
        <g className="rm-flut" style={av({ t: 2.6 + r() * 1.2, d: -i * 0.35 })}>
          <path d={`M${f(-w / 2)} 0H${f(w / 2)}V${f(h)}L0 ${f(h + w * 0.42)}L${f(-w / 2)} ${f(h)}Z`} className={em ? "rm-fe" : "rm-fc"} />
          {em ? <Cres x={0} y={h * 0.42} s={1.15 * sz} k="c" /> : <path d={`M0 ${f(h * 0.22)}L${f(4 * sz)} ${f(h * 0.5)}L0 ${f(h * 0.78)}L${f(-4 * sz)} ${f(h * 0.5)}Z`} className="rm-em" />}
          <circle cx="0" cy={f(h * (em ? 0.78 : 0.5))} r={f(1.5 * sz)} className="rm-gd" />
        </g>
      </g>,
    );
  }
  return <g><path d={poly(cv.pts)} className="rm-wire" strokeWidth={f(1.8 * sz)} />{el}</g>;
}
/** Untaian lampu kecil berwarna emas hangat; halo berkedip berurutan. */
function Lights({ cv, n, sz = 1, seq = "yoyw", seed = 1, halo = 1 }: { cv: Cv; n: number; sz?: number; seq?: string; seed?: number; halo?: number }) {
  const r = rng(seed * 31 + 7), el: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, [x, y] = cv.pt(t), c = seq[i % seq.length], col = GLOW[c], dl = -(i * 0.3 + r() * 0.1);
    el.push(
      <g key={i} transform={`translate(${f(x)} ${f(y)}) scale(${f(sz)}) rotate(${f(-4 + r() * 8)})`}>
        <Halo x={0} y={11} r={16 * halo} c={c} a={{ t: 2.6, d: dl }} k="h" />
        <rect x="-2.4" y="-1" width="4.8" height="4.6" rx="1" className="rm-sock" />
        <path d="M-3.2 3.6C-6.6 8 -6.2 14 0 16C6.2 14 6.6 8 3.2 3.6Z" fill={col} className="rm-bulb" />
        <ellipse cx="-1.8" cy="8.6" rx="1.2" ry="2.4" className="rm-hl" transform="rotate(14 -1.8 8.6)" />
      </g>,
    );
  }
  return <g><path d={poly(cv.pts)} className="rm-wire" strokeWidth={f(1.8 * sz)} />{el}</g>;
}
/** Debu emas yang naik pelan sambil bergoyang, ditambah beberapa kilau bintang. */
function Dust({ n, w, h, seed = 1 }: { n: number; w: number; h: number; seed?: number }) {
  const r = rng(seed * 17 + 3), el: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const x = r() * w, rr = 1 + r() * 2.2;
    el.push(<g key={i} transform={`translate(${f(x)} 0)`}><g className="rm-rise" style={av({ t: 12 + r() * 14, d: -r() * 24 }, { "--fh": `${h + 40}px` })}><g className="rm-drift" style={av({ t: 3 + r() * 4, d: -r() * 6 })}><circle r={f(rr)} className="rm-dust rm-tw" style={av({ t: 2 + r() * 2, d: -r() * 3 })} /></g></g></g>);
  }
  return <g>{el}</g>;
}
/** Awan sprite yang melayang perlahan melintasi layar. */
const Cloud = ({ n, y, w, t, d, o = 0.7, k }: { n: string; y: number; w: number; t: number; d: number; o?: number; k: string }) => (
  <g key={k} className="rm-cloud" style={av({ t, d }, { "--cw": "1900px" })}><g transform="translate(-200 0)"><Mi n={n} x={0} y={y} w={w} o={o} /></g></g>
);
/** Skyline masjid siluet dengan jendela berpendar (di dasar latar). */
function Skyline({ y, seed = 1, s = 1 }: { y: number; seed?: number; s?: number }) {
  const r = rng(seed * 13 + 1), el: ReactNode[] = [];
  let x = -20, i = 0;
  while (x < 1640) {
    const kind = i % 5, bw = (90 + r() * 70) * s, bh = (44 + r() * 40) * s;
    if (kind === 0 || kind === 3) {
      const dr = bw * 0.42;
      el.push(<g key={i}><rect x={f(x)} y={f(y - bh)} width={f(bw)} height={f(bh + 40)} className="rm-sk" /><path d={`M${f(x + bw / 2 - dr)} ${f(y - bh)}A${f(dr)} ${f(dr * 1.1)} 0 0 1 ${f(x + bw / 2 + dr)} ${f(y - bh)}Z`} className="rm-sk" /><path d={`M${f(x + bw / 2)} ${f(y - bh - dr * 1.1)}V${f(y - bh - dr * 1.1 - 12 * s)}`} className="rm-sk-l" /><Cres x={x + bw / 2} y={y - bh - dr * 1.1 - 17 * s} s={0.9 * s} k="c" c="rm-gd" /></g>);
    } else {
      const mw = 14 * s, mh2 = (bh + 52) * s;
      el.push(<g key={i}><rect x={f(x)} y={f(y - mh2)} width={f(mw)} height={f(mh2 + 40)} className="rm-sk" /><path d={`M${f(x - 2)} ${f(y - mh2)}L${f(x + mw / 2)} ${f(y - mh2 - 26 * s)}L${f(x + mw + 2)} ${f(y - mh2)}Z`} className="rm-sk" /><rect x={f(x + bw * 0.3)} y={f(y - bh * 0.7)} width={f(bw * 0.7)} height={f(bh * 0.7 + 40)} className="rm-sk" /></g>);
    }
    if (r() > 0.2) el.push(<rect key={`w${i}`} x={f(x + bw * 0.5)} y={f(y - bh * 0.45)} width={f(5 * s)} height={f(9 * s)} rx={f(2.5 * s)} className="rm-win" style={av({ t: 3 + r() * 3, d: -r() * 5 })} />);
    x += bw + 28 * s + r() * 50; i++;
  }
  return <g>{el}</g>;
}

/* ---------- lapisan depan: jalur tipis di padding atas ---------- */
const FRONT: Record<string, { n: number; seq: string; sag: number }> = {
  dashboard: { n: 30, seq: "yoyw", sag: 7 }, products: { n: 34, seq: "yyog", sag: 6 }, outgoing: { n: 28, seq: "oyoy", sag: 8 }, incoming: { n: 30, seq: "yowy", sag: 7 },
  history: { n: 32, seq: "wywy", sag: 6 }, finance: { n: 30, seq: "yyyw", sag: 7 }, sync: { n: 36, seq: "gyoy", sag: 5 }, users: { n: 26, seq: "ygoy", sag: 8 },
};
export function ramadanFront(view: string): ReactNode {
  const c = FRONT[view] ?? FRONT.dashboard, cv = curve(0, 13, 1600, 13, c.sag, 60), el: ReactNode[] = [];
  el.push(<path key="band" d="M0 0H1600V8H0Z" className="rm-band" />);
  el.push(<Flags key="f" cv={cv} n={c.n} sz={0.52} seed={view.length} />);
  [[210, 26], [690, 24], [1010, 28]].forEach(([x, y], i) => el.push(<Spark key={`s${i}`} x={x} y={y} s={0.5} a={{ d: -i * 0.9 }} k={`s${i}`} />));
  return el;
}

/* ---------- lapisan belakang (di bawah kartu): komposisi khas tiap menu ---------- */
type DL = [string, number, number, number];
export function ramadanBack(view: string): ReactNode {
  const el: ReactNode[] = [], E = (n: ReactNode) => el.push(n);
  const hangs = (g: Cv, list: DL[], rib = false) => list.forEach(([n, x, len, w], i) => E(<Dang key={`d${i}`} k={`d${i}`} x={x} y0={g.at(x) + 4} len={len} n={n} w={w} a={{ d: -i * 0.8 }} rib={rib} self={n.startsWith("lantern")} />));
  if (view === "products") {
    const g = curve(720, 14, 1600, 20, 16, 50); E(<Rope key="g" cv={g} sz={0.8} seed={3} />);
    hangs(g, [["lantern-d", 880, 0, 46], ["star-a", 990, 26, 30], ["lantern-f", 1100, 0, 40], ["star-c", 1210, 40, 26], ["lantern-e", 1330, 0, 46], ["star-a", 1440, 22, 30]]);
    E(<g key="mn" className="rm-sw" style={av({ t: 5 })}><Halo x={1548} y={g.at(1548) + 48} r={52} c="y" k="mh" /><Mi n="moon-b" x={1548} y={g.at(1548) - 4} w={64} c /></g>);
    E(<Spark key="s1" x={950} y={106} s={0.9} k="s1" />); E(<Spark key="s2" x={1450} y={100} s={0.7} a={{ d: -1 }} k="s2" />);
  } else if (view === "incoming") {
    const g = curve(740, 14, 1600, 18, 14, 50); E(<Rope key="g" cv={g} sz={0.75} seed={8} />);
    hangs(g, [["lantern-d", 880, 0, 44], ["star-a", 1010, 26, 30], ["lantern-e", 1130, 0, 44], ["star-c", 1250, 38, 26], ["lantern-f", 1360, 0, 40]]);
    E(<g key="kc" className="rm-bob"><Mi n="ket-cheer" x={1510} y={-56} w={100} c /></g>);
    E(<Spark key="s1" x={800} y={100} s={0.9} k="s1" />); E(<Spark key="s2" x={1250} y={112} s={0.7} a={{ d: -1.2 }} k="s2" />);
  } else if (view === "outgoing") {
    E(<g key="kt" className="rm-bob"><Mi n="ketb-star" x={1390} y={-60} w={110} c /></g>); E(<g key="kl" className="rm-bob" style={av({ d: -1.2 })}><Mi n="ketb-lantern" x={1530} y={-56} w={98} c /></g>);
    E(<Dang key="tag" k="tag" x={1060} y0={8} len={30} n="sign-b" w={176} a={{ t: 5.4 }} rib />);
    E(<Lant key="l1" k="l1" n="lantern-b" x={850} y0={4} w={36} a={{ d: -1 }} />); E(<Lant key="l2" k="l2" n="lantern-f" x={1250} y0={4} w={34} a={{ d: -2 }} />);
    E(<Spark key="s1" x={790} y={96} s={0.9} k="s1" />); E(<Spark key="s2" x={1210} y={110} s={0.7} a={{ d: -1.4 }} k="s2" />);
  } else if (view === "history") {
    const g = curve(740, 12, 1600, 18, 14, 50); E(<Rope key="g" cv={g} sz={0.75} seed={5} />);
    E(<Lant key="l1" k="l1" n="lantern-a" x={1010} y0={g.at(1010) + 2} w={56} a={{ t: 5 }} />);
    E(<Lant key="l2" k="l2" n="lantern-c" x={1330} y0={g.at(1330) + 2} w={52} a={{ t: 5.6, d: -2 }} />);
    hangs(g, [["star-e", 880, 34, 30], ["star-a", 1170, 54, 34], ["star-c", 1470, 30, 28]]);
    E(<Spark key="s1" x={780} y={110} k="s1" />);
  } else if (view === "finance") {
    const g = curve(700, 12, 1600, 18, 20, 50); E(<Rope key="g" cv={g} sz={0.75} seed={9} />);
    hangs(g, [["star-a", 800, 30, 34], ["star-c", 950, 56, 30], ["star-e", 1120, 26, 32], ["star-a", 1290, 48, 34], ["star-c", 1450, 30, 30]]);
    E(<Lant key="l1" k="l1" n="lantern-d" x={1040} y0={g.at(1040) + 2} w={40} a={{ d: -1 }} />);
    E(<g key="mn" className="rm-sw" style={av({ t: 5, d: -1 })}><Halo x={1556} y={g.at(1556) + 52} r={54} c="y" k="mh" /><Mi n="moon-b" x={1556} y={g.at(1556) - 4} w={70} c /></g>);
    E(<Spark key="s1" x={900} y={116} k="s1" />); E(<Spark key="s2" x={1240} y={120} s={0.8} a={{ d: -1 }} k="s2" />);
  } else if (view === "sync") {
    const a = curve(700, 12, 1600, 120, 10, 50), b = curve(1600, 12, 700, 120, 10, 50); E(<Flags key="a" cv={a} n={16} sz={0.8} seed={2} />); E(<Flags key="b" cv={b} n={16} sz={0.8} seed={4} />);
    E(<g key="wd" className="rm-sw" style={av({ t: 6 })}><Halo x={1150} y={90} r={72} c="y" k="wh" /><Mi n="window" x={1150} y={38} w={96} c /></g>);
    E(<Lant key="l1" k="l1" n="lantern-f" x={730} y0={10} w={34} a={{ t: 4.4 }} />); E(<Lant key="l2" k="l2" n="lantern-f" x={1570} y0={10} w={34} a={{ t: 4.4, d: -1.4 }} />);
  } else if (view === "users") {
    const g = curve(740, 12, 1600, 14, 14, 50); E(<Rope key="g" cv={g} sz={0.75} seed={4} />);
    hangs(g, [["ket-cheer", 880, 22, 70], ["ketb-quran", 1040, 40, 64], ["ket-pray", 1200, 20, 66], ["ketb-cheer", 1340, 34, 66], ["ket-quran", 1480, 24, 66]], true);
  } else {
    const g = curve(900, 10, 1600, 14, 10, 40); E(<Rope key="g" cv={g} sz={0.65} seed={6} />);
    hangs(g, [["star-a", 1080, 24, 28], ["lantern-b", 1300, 0, 34], ["star-c", 1500, 28, 26]]);
    E(<Spark key="s1" x={1500} y={92} s={0.8} k="s1" />); E(<Spark key="s2" x={1350} y={80} s={0.6} a={{ d: -1 }} k="s2" />);
  }
  return el;
}

/* ---------- komposisi penuh (login / pratinjau tema) ---------- */
export function ramadanHangFull(): ReactNode {
  const el: ReactNode[] = [], rc = curve(0, 54, 1600, 54, 16, 80), fc = curve(0, 30, 1600, 30, 12, 80), lc = curve(0, 86, 1600, 86, 14, 80);
  el.push(<Rope key="r" cv={rc} sz={1} seed={2} />);
  el.push(<Flags key="f" cv={fc} n={34} sz={0.8} seed={3} />);
  el.push(<Lights key="l" cv={lc} n={34} sz={0.8} seq="yoyw" seed={4} />);
  ([["lantern-a", 130, 54], ["lantern-d", 380, 47], ["lantern-c", 640, 50], ["lantern-b", 960, 42], ["lantern-e", 1230, 48], ["lantern-f", 1480, 45]] as [string, number, number][]).forEach(([n, x, w], i) => el.push(<Lant key={`ln${i}`} k={`ln${i}`} n={n} x={x} y0={rc.at(x) + 4} w={w} a={{ t: 4.6 + (i % 3) * 0.6, d: -i * 0.8 }} />));
  ([["star-a", 250, 40, 34], ["star-c", 520, 30, 28], ["star-e", 800, 36, 30], ["star-a", 1100, 28, 32], ["star-c", 1370, 40, 28]] as DL[]).forEach(([n, x, len, w], i) => el.push(<Dang key={`s${i}`} k={`s${i}`} x={x} y0={rc.at(x) + 6} len={len} n={n} w={w} a={{ d: -i * 0.7 }} />));
  [[190, 140], [600, 140], [1170, 150], [1560, 150]].forEach(([x, y], i) => el.push(<Spark key={`sp${i}`} x={x} y={y} s={0.8} a={{ d: -i * 0.8 }} k={`sp${i}`} />));
  return el;
}

/* ---------- dasar halaman login (digambar sendiri, tanpa sprite) ---------- */
/** Masjid siluet bergaya kartun: kubah zamrud, dua menara, pintu & jendela berpendar. Titik (0,0) = tanah, tinggi ±160. */
function Mosque({ x, g, s = 1, seed = 1, k }: { x: number; g: number; s?: number; seed?: number; k: string }) {
  const win = [-62, -30, 30, 62];
  return (
    <g key={k} transform={`translate(${f(x)} ${f(g)}) scale(${f(s)})`}>
      <Halo x={0} y={-16} r={70} c="y" a={{ t: 4, d: -seed }} k="dh" />
      <rect x="-92" y="-58" width="184" height="58" rx="3" className="rm-mw" />
      <rect x="-92" y="-62" width="184" height="6" className="rm-gd" />
      {[-70, 70].map((cx) => <g key={cx}><rect x={cx - 17} y="-84" width="34" height="26" className="rm-mw" /><path d={`M${cx - 19} -84A19 21 0 0 1 ${cx + 19} -84Z`} className="rm-md" /><path d={`M${cx} -105V-116`} className="rm-gl2" /><Cres x={cx} y={-121} s={0.8} k="c" /></g>)}
      <rect x="-34" y="-96" width="68" height="36" className="rm-mw" /><rect x="-36" y="-98" width="72" height="5" className="rm-gd" />
      <path d="M-38 -98A38 46 0 0 1 38 -98Z" className="rm-md" /><path d="M-26 -98A26 30 0 0 1 -6 -126" className="rm-dh" />
      <path d="M0 -144V-162" className="rm-gl2" /><Cres x={0} y={-168} s={1.1} k="c" />
      {[-112, 112].map((cx) => <g key={cx}><rect x={cx - 7} y="-130" width="14" height="130" className="rm-mw" /><rect x={cx - 11} y="-104" width="22" height="6" className="rm-gd" /><rect x={cx - 11} y="-132" width="22" height="5" className="rm-gd" /><path d={`M${cx - 9} -132L${cx} -166L${cx + 9} -132Z`} className="rm-md" /><Cres x={cx} y={-172} s={0.8} k="c" /><rect x={cx - 2.5} y="-92" width="5" height="11" rx="2.5" className="rm-win" style={av({ t: 3.4 + seed, d: -seed })} /><rect x={cx - 2.5} y="-60" width="5" height="11" rx="2.5" className="rm-win" style={av({ t: 4, d: -seed - 1 })} /></g>)}
      {win.map((cx, i) => <path key={cx} d={`M${cx - 6} -14V-36A6 7 0 0 1 ${cx + 6} -36V-14Z`} className="rm-win" style={av({ t: 3 + i * 0.7, d: -i * 0.9 - seed })} />)}
      <path d="M-14 0V-28A14 17 0 0 1 14 -28V0Z" className="rm-door" /><path d="M-14 0V-28A14 17 0 0 1 14 -28V0Z" className="rm-dl" />
      <rect x="-30" y="0" width="60" height="5" className="rm-st" /><rect x="-38" y="5" width="76" height="4" className="rm-st" />
    </g>
  );
}
/** Pohon palem: batang melengkung bercincin + pelepah yang bergoyang. */
function PalmT({ x, g, s = 1, lean = 20, seed = 1, k }: { x: number; g: number; s?: number; lean?: number; seed?: number; k: string }) {
  const r = rng(seed * 7 + 2), top: Pt = [lean, -118], fr: ReactNode[] = [];
  for (let i = 0; i < 9; i++) {
    const a = -170 + i * 20 + (r() - 0.5) * 8, L = 46 + r() * 16, rad = (a * Math.PI) / 180, ex = Math.cos(rad) * L, ey = Math.sin(rad) * L * 0.7 + (Math.abs(ex) / L) * 12;
    fr.push(<path key={i} d={`M0 0Q${f(ex * 0.5)} ${f(ey * 0.5 - 14)} ${f(ex)} ${f(ey)}Q${f(ex * 0.55)} ${f(ey * 0.5 - 2)} 0 3Z`} className={i % 2 ? "rm-pf" : "rm-pf2"} />);
  }
  return (
    <g key={k} transform={`translate(${f(x)} ${f(g)}) scale(${f(s)})`}>
      <path d={`M0 0Q${f(lean * 0.2)} -60 ${f(top[0])} ${f(top[1])}`} className="rm-pt" strokeWidth="9" />
      <path d={`M0 0Q${f(lean * 0.2)} -60 ${f(top[0])} ${f(top[1])}`} className="rm-pr" strokeWidth="9" strokeDasharray="2 7" />
      <g transform={`translate(${f(top[0])} ${f(top[1])})`}><g className="rm-sw" style={av({ t: 5 + (seed % 3), d: -seed })}>{fr}<circle cx="-3" cy="4" r="3.4" className="rm-dt" /><circle cx="3" cy="5" r="3.4" className="rm-dt" /></g></g>
    </g>
  );
}
/** Lentera berdiri di tanah dengan cahaya berdenyut. */
function LStand({ x, g, s = 1, d = 0, k }: { x: number; g: number; s?: number; d?: number; k: string }) {
  return (
    <g key={k} transform={`translate(${f(x)} ${f(g)}) scale(${f(s)})`}>
      <Halo x={0} y={-40} r={46} c="y" a={{ t: 3.2, d }} k="lh" />
      <path d="M-3 0H3L2 -16H-2Z" className="rm-gd" /><rect x="-12" y="-20" width="24" height="5" rx="2" className="rm-gd" />
      <path d="M-11 -20L-14 -52L14 -52L11 -20Z" className="rm-lb" /><path d="M-8 -23L-10 -49L10 -49L8 -23Z" className="rm-lg" style={av({ t: 2.6, d })} />
      <path d="M0 -23V-49M-8 -36H8" className="rm-lbar" />
      <path d="M-16 -52H16L9 -62H-9Z" className="rm-gd" /><path d="M-6 -62A6 7 0 0 1 6 -62Z" className="rm-md" /><path d="M0 -68V-76" className="rm-gl2" /><circle cx="0" cy="-78" r="2.2" className="rm-gd" />
    </g>
  );
}
const Bloom = ({ x, y, s = 1, k, c = "rm-fw" }: { x: number; y: number; s?: number; k: string; c?: string }) => (
  <g key={k} transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-4.4" rx="2.8" ry="4.6" transform={`rotate(${a})`} className={c} />)}<circle r="2.2" className="rm-gd" /></g>
);
export function ramadanBase(): ReactNode {
  const g = 205, el: ReactNode[] = [], r = rng(31);
  const hill = (y: number, amp: number, seed: number) => { const q = rng(seed); const p: Pt[] = []; for (let x = -40; x <= 1640; x += 80) p.push([x, y - Math.abs(Math.sin(x * 0.006 + seed)) * amp - q() * 6]); let d = `M-40 240L-40 ${f(p[0][1])}`; for (let i = 1; i < p.length; i++) { const [px, py] = p[i - 1], [qx, qy] = p[i], mx = (px + qx) / 2; d += `C${f(mx)} ${f(py)} ${f(mx)} ${f(qy)} ${f(qx)} ${f(qy)}`; } return d + "L1640 240Z"; };
  el.push(<path key="h1" d={hill(168, 34, 2)} className="rm-hl2" />);
  el.push(<g key="far" opacity=".55"><Mosque x={800} g={186} s={0.55} seed={3} k="mf" /></g>);
  el.push(<path key="h2" d={hill(g, 22, 5)} className="rm-hl1" />);
  el.push(<PalmT key="p1" x={60} g={g + 6} s={1.05} lean={18} seed={1} k="p1" />, <PalmT key="p2" x={470} g={g + 4} s={0.8} lean={-14} seed={2} k="p2" />);
  el.push(<Mosque key="m1" x={265} g={g + 4} s={1.05} seed={1} k="m1" />);
  el.push(<PalmT key="p3" x={1070} g={g + 4} s={0.8} lean={16} seed={3} k="p3" />, <PalmT key="p4" x={1530} g={g + 6} s={1.05} lean={-20} seed={4} k="p4" />);
  el.push(<Mosque key="m2" x={1310} g={g + 4} s={0.95} seed={2} k="m2" />);
  el.push(<LStand key="l1" x={540} g={g + 6} s={0.9} d={-0.6} k="l1" />, <LStand key="l2" x={1130} g={g + 6} s={0.9} d={-1.5} k="l2" />, <LStand key="l3" x={160} g={g + 8} s={0.7} d={-2} k="l3" />, <LStand key="l4" x={1440} g={g + 8} s={0.7} d={-0.9} k="l4" />);
  for (let i = 0; i < 18; i++) { const x = 20 + i * 90 + r() * 50; if ((x > 150 && x < 400) || (x > 1200 && x < 1420)) continue; el.push(<Bloom key={`b${i}`} x={x} y={g + 16 + r() * 14} s={0.7 + r() * 0.5} k={`b${i}`} c={i % 3 ? "rm-fw" : "rm-fy"} />); }
  [[340, 140], [780, 170], [1000, 150], [1220, 120]].forEach(([x, y], i) => el.push(<Spark key={`sp${i}`} x={x} y={y} s={0.55} a={{ d: -i * 0.8 }} k={`sp${i}`} />));
  el.push(<Dust key="du" n={14} w={1600} h={240} seed={5} />);
  return el;
}

/* ---------- latar di belakang UI ---------- */
type Spec =
  | { k: "rope"; c: [number, number, number, number, number]; sz?: number; at?: DL[]; seed?: number }
  | { k: "flags"; c: [number, number, number, number, number]; n: number; sz?: number }
  | { k: "lights"; c: [number, number, number, number, number]; n: number; sz?: number; seq?: string }
  | { k: "sprite"; n: string; x: number; y: number; w: number; a?: Anim; bob?: boolean; glow?: string };
const BD: Record<string, Spec[]> = {
  dashboard: [
    { k: "rope", c: [-40, 170, 1640, 130, 70], sz: 1.25, seed: 1, at: [["lantern-d", 330, 0, 70], ["star-a", 650, 44, 56], ["lantern-c", 1010, 0, 70], ["star-c", 1300, 40, 50]] },
    { k: "sprite", n: "moon-b", x: 820, y: 90, w: 130, a: { t: 6 }, glow: "y" },
    { k: "lights", c: [-40, 640, 1640, 690, 90], n: 38, sz: 1.5, seq: "yoyw" },
    { k: "flags", c: [118, -20, 80, 560, 8], n: 14, sz: 1.2 }, { k: "sprite", n: "lantern-b", x: 80, y: 540, w: 70, a: { t: 5 }, glow: "y" },
    { k: "flags", c: [1490, -20, 1530, 500, 8], n: 12, sz: 1.2 }, { k: "sprite", n: "lantern-f", x: 1530, y: 490, w: 70, a: { t: 5 }, glow: "y" },
  ],
  products: [
    { k: "rope", c: [-40, 120, 1640, 150, 50], sz: 1.2, seed: 2, at: [["lantern-a", 260, 0, 80], ["lantern-e", 640, 0, 80], ["lantern-d", 1020, 0, 80], ["lantern-c", 1400, 0, 80]] },
    { k: "rope", c: [-40, 760, 1640, 760, 80], sz: 1.25, seed: 4, at: [["star-a", 300, 14, 60], ["star-c", 800, 32, 56], ["star-e", 1250, 16, 60]] },
    { k: "flags", c: [-40, -10, 1640, 840, 0], n: 40, sz: 1.1 }, { k: "flags", c: [1640, -10, -40, 840, 0], n: 40, sz: 1.1 },
    { k: "sprite", n: "window", x: 800, y: 340, w: 210, a: { t: 6 }, glow: "y" },
  ],
  incoming: [
    { k: "rope", c: [-40, 130, 1640, 160, 60], sz: 1.2, seed: 8, at: [["lantern-a", 300, 0, 80], ["lantern-d", 700, 0, 80], ["lantern-e", 1100, 0, 80], ["lantern-c", 1450, 0, 80]] },
    { k: "lights", c: [-40, 700, 1640, 690, 80], n: 38, sz: 1.4, seq: "yowy" },
    { k: "sprite", n: "ket-cheer", x: 240, y: 740, w: 140, bob: true }, { k: "sprite", n: "dates-b", x: 1130, y: 770, w: 130 }, { k: "sprite", n: "teapot-b", x: 1330, y: 740, w: 150 },
  ],
  outgoing: [
    { k: "rope", c: [1340, -20, 1340, 940, 0], sz: 1.2, seed: 3 }, { k: "rope", c: [-40, 700, 1640, 700, 0], sz: 1.1, seed: 5 },
    { k: "sprite", n: "bedug-b", x: 1360, y: 560, w: 260, a: { t: 4.2 } },
    { k: "lights", c: [-40, 120, 1640, 150, 70], n: 36, sz: 1.4, seq: "oyoy" },
    { k: "sprite", n: "ketb-star", x: 250, y: 740, w: 150, bob: true }, { k: "sprite", n: "tasbih-b", x: 1000, y: 700, w: 190 },
  ],
  history: [
    { k: "rope", c: [-40, 140, 1640, 140, 50], sz: 1.2, seed: 5, at: [["lantern-a", 300, 0, 100], ["lantern-c", 1100, 0, 100], ["star-a", 700, 36, 66]] },
    { k: "lights", c: [-40, 540, 1640, 570, 70], n: 38, sz: 1.4, seq: "wywy" },
    { k: "sprite", n: "palm", x: 1400, y: 560, w: 190 }, { k: "sprite", n: "mosque-b", x: 190, y: 600, w: 360 },
  ],
  finance: [
    { k: "rope", c: [-40, 160, 1640, 190, 60], sz: 1.2, seed: 9, at: [["star-a", 220, 46, 66], ["star-c", 520, 86, 62], ["star-e", 820, 36, 62], ["star-a", 1120, 102, 66], ["star-c", 1420, 50, 62], ["lantern-d", 680, 0, 70], ["lantern-e", 1280, 0, 70]] },
    { k: "rope", c: [-40, 620, 1640, 600, 80], sz: 1.2, seed: 6, at: [["star-a", 400, 16, 70], ["star-e", 1000, 44, 66]] },
    { k: "sprite", n: "moon-b", x: 1460, y: 540, w: 140, a: { t: 6 }, glow: "y" },
  ],
  sync: [
    { k: "flags", c: [-40, 80, 1640, 760, 40], n: 46, sz: 1.2 }, { k: "flags", c: [-40, 760, 1640, 80, 40], n: 46, sz: 1.2 },
    { k: "sprite", n: "moon", x: 800, y: 250, w: 250, a: { t: 7 }, glow: "y" },
    { k: "lights", c: [-40, 440, 1640, 440, 30], n: 36, sz: 1.3, seq: "gyoy" },
  ],
  users: [
    { k: "rope", c: [-40, 150, 1640, 150, 60], sz: 1.2, seed: 4, at: [["ket-cheer", 300, 66, 130], ["ketb-quran", 640, 96, 120], ["ket-pray", 980, 66, 120], ["ketb-lantern", 1320, 86, 130]] },
    { k: "lights", c: [-40, 640, 1640, 650, 80], n: 38, sz: 1.4, seq: "ygoy" },
    { k: "sprite", n: "palm", x: 1450, y: 600, w: 170 },
  ],
};
export function RamadanBackdrop({ view = "dashboard", className = "" }: { view?: string; className?: string }) {
  const ready = useClientOnly();
  if (!ready) return null;
  const el: ReactNode[] = [];
  el.push(<g key="sky" className="rm-skl"><Skyline y={900} seed={view.length} s={1.15} /></g>);
  el.push(<Cloud key="c1" n="cloud-a" y={40 + (view.length % 3) * 30} w={130} t={150} d={-20} k="c1" />, <Cloud key="c2" n="cloud-b" y={470} w={150} t={190} d={-90} o={0.55} k="c2" />);
  (BD[view] ?? BD.dashboard).forEach((s, i) => {
    if (s.k === "rope") {
      const cv = curve(...s.c, 70); el.push(<Rope key={`p${i}`} cv={cv} sz={s.sz} seed={s.seed ?? i} />);
      s.at?.forEach(([n, x, len, ww], j) => {
        const lan = n.startsWith("lantern");
        el.push(lan ? <Lant key={`a${i}-${j}`} k={`a${i}-${j}`} n={n} x={x} y0={cv.at(x) + 5} w={ww} a={{ d: -(i + j) * 0.9 }} /> : <Dang key={`a${i}-${j}`} k={`a${i}-${j}`} x={x} y0={cv.at(x) + 5} len={len} n={n} w={ww} a={{ d: -(i + j) * 0.9 }} rib />);
      });
    } else if (s.k === "lights") el.push(<Lights key={`l${i}`} cv={curve(...s.c, 90)} n={s.n} sz={s.sz} seq={s.seq} seed={i + 2} />);
    else if (s.k === "flags") el.push(<Flags key={`f${i}`} cv={curve(...s.c, 80)} n={s.n} sz={s.sz} seed={i + 1} />);
    else {
      const h = mh(s.n, s.w);
      el.push(<g key={`s${i}`} className={s.bob ? "rm-bob" : "rm-sw"} style={av(s.a)}>{s.glow && <Halo x={s.x} y={s.y + h * 0.55} r={s.w * 0.8} c={s.glow} k={`sg${i}`} />}<Mi n={s.n} x={s.x} y={s.y} w={s.w} c /></g>);
    }
  });
  [[210, 90], [700, 360], [1180, 300], [440, 520], [1350, 780]].forEach(([x, y], i) => el.push(<Spark key={`sp${i}`} x={x} y={y} s={1.2} a={{ d: -i * 0.9 }} k={`sp${i}`} />));
  return (
    <div className={`hw-bd rm-bd ${className}`} aria-hidden="true">
      <svg className="dc" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" focusable="false"><RamadanDefs />{el}<Dust n={40} w={1600} h={900} seed={view.length} /></svg>
    </div>
  );
}
