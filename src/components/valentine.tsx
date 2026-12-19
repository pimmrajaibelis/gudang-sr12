"use client";

import type { CSSProperties, ReactNode } from "react";
import { f, rng, useClientOnly } from "./leafkit";

/**
 * Hiasan tema Valentine: sprite dari sheet (balon hati, lengkungan mawar, lampu jalan, beruang, kelinci, buket, kue, surat bersayap, dll)
 * + elemen SVG yang digambar sendiri dan beranimasi (pita satin dengan simpul & hati kecil, bendera hati berkibar,
 * lampu kelap-kelip, hati melayang naik, awan merah muda, renda berombak, bukit, kilau emas).
 * Warna lewat kelas di valentine.css.
 */
type Pt = [number, number];
const VP = "/decor/valentine/";
const VR: Record<string, [number, number]> = {"a-arch":[562,450],"a-balloons":[312,368],"a-bike":[408,283],"a-bouquet":[272,275],"a-bow":[181,137],"a-bridge":[592,259],"a-cat":[256,262],"a-cupcake":[201,246],"a-envelope":[219,164],"a-gift":[377,301],"a-heartbox":[185,164],"a-hotair":[366,447],"a-lamp":[156,624],"a-roses":[149,139],"a-sign":[435,360],"a-wings":[216,105],"b-balloons":[291,381],"b-balloons2":[198,288],"b-bear":[323,367],"b-bouquet":[334,395],"b-bowcharm":[124,202],"b-bunny":[259,350],"b-cake":[295,276],"b-dome":[252,353],"b-envelope":[218,158],"b-gifts":[364,298],"b-goldheart":[132,129],"b-heart":[166,145],"b-heartbox":[259,231],"b-lantern":[189,326],"b-lolli":[117,211],"b-pillow":[308,250],"b-post":[248,263],"b-sign":[659,364],"b-wreath":[279,286],"c-bag":[232,275],"c-balloons":[276,239],"c-bear":[305,333],"c-bouq2":[214,322],"c-bouquet":[294,388],"c-cake":[340,311],"c-chalk":[295,294],"c-cupid":[260,231],"c-dome":[233,339],"c-envelope":[198,144],"c-gingham":[210,231],"c-hballoon":[220,288],"c-heart1":[107,88],"c-heart2":[102,78],"c-heart3":[115,94],"c-heart4":[112,90],"c-heartbox":[299,291],"c-heartbox2":[238,229],"c-jar":[187,263],"c-rings":[184,165],"c-scroll":[241,184],"c-sign":[595,390]};
type Anim = { t?: number; d?: number; s?: number };
const av = (a?: Anim, extra: Record<string, string | number> = {}) => ({ "--t": `${a?.t ?? 4.5}s`, "--dl": `${a?.d ?? 0}s`, "--s": a?.s ?? 1, ...extra }) as CSSProperties;

function Vi({ n, x, y, w, c, flip, o }: { n: string; x: number; y: number; w: number; c?: boolean; flip?: boolean; o?: number }) {
  const [rw, rh] = VR[n], h = (w * rh) / rw, X = c ? x - w / 2 : x;
  return <image href={`${VP}${n}.webp`} x={f(X)} y={f(y)} width={f(w)} height={f(h)} opacity={o} transform={flip ? `translate(${f(2 * X + w)} 0) scale(-1 1)` : undefined} preserveAspectRatio="none" />;
}
const vh = (n: string, w: number) => (w * VR[n][1]) / VR[n][0];
const curve = (x0: number, y0: number, x1: number, y1: number, sag: number, n = 40) => {
  const cy = (y0 + y1) / 2 + sag * 2;
  const pt = (t: number): Pt => [(1 - t) * x0 + t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1];
  const tan = (t: number) => { const a = pt(Math.max(0, t - 0.01)), b = pt(Math.min(1, t + 0.01)); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  return { pts: Array.from({ length: n + 1 }, (_, i) => pt(i / n)), pt, tan, at: (x: number) => pt(Math.min(1, Math.max(0, (x - x0) / (x1 - x0))))[1], len: Math.hypot(x1 - x0, y1 - y0) + Math.abs(sag) * 1.4 };
};
type Cv = ReturnType<typeof curve>;
const poly = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${f(p[0])} ${f(p[1])}`).join("");
const HP = "M0 7C-11 -2 -9 -11 -3.4 -11C-1.4 -11 0 -9.4 0 -8C0 -9.4 1.4 -11 3.4 -11C9 -11 11 -2 0 7Z";

/* ---------- defs ---------- */
const GLOW: Record<string, string> = { p: "#ff8fab", r: "#ff4d6d", w: "#fff3d6", g: "#ffd36b" };
export function ValentineDefs() {
  return (
    <defs>
      {Object.entries(GLOW).map(([k, c]) => (
        <radialGradient id={`vg-${k}`} key={k}><stop offset="0" stopColor={c} stopOpacity=".9" /><stop offset=".42" stopColor={c} stopOpacity=".32" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>
      ))}
      <linearGradient id="vgrib" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff6b88" /><stop offset="1" stopColor="#c8203f" /></linearGradient>
    </defs>
  );
}

/* ---------- elemen animasi kecil ---------- */
const Spark = ({ x, y, s = 1, a, k }: { x: number; y: number; s?: number; a?: Anim; k: string }) => (
  <g key={k} transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}><path d="M0 -10L2.6 -2.6L10 0L2.6 2.6L0 10L-2.6 2.6L-10 0L-2.6 -2.6Z" className="vl-sp vl-tw" style={av({ t: 2.8, ...a })} /></g>
);
const Halo = ({ x, y, r, c, a, k }: { x: number; y: number; r: number; c: string; a?: Anim; k: string }) => <circle key={k} cx={f(x)} cy={f(y)} r={f(r)} fill={`url(#vg-${c})`} className="vl-halo" style={av({ t: 2.8, ...a })} />;
/** Hati kecil yang berdenyut (detak jantung). */
const Heart = ({ x, y, s = 1, c = "vl-h1", a, k, beat = true }: { x: number; y: number; s?: number; c?: string; a?: Anim; k: string; beat?: boolean }) => (
  <g key={k} transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}><g className={beat ? "vl-beat" : undefined} style={av({ t: 1.6, ...a })}><path d={HP} className={c} /><ellipse cx="-4" cy="-6" rx="2" ry="1.3" transform="rotate(-30 -4 -6)" className="vl-hl" /></g></g>
);
/** Simpul pita kecil. */
const Bow = ({ x, y, s = 1, k, c = "vl-rb2" }: { x: number; y: number; s?: number; k: string; c?: string }) => (
  <g key={k} transform={`translate(${f(x)} ${f(y)}) scale(${f(s)})`}>
    <path d="M0 0C-5 -9 -17 -8 -15 0C-17 8 -5 9 0 0Z" className={c} /><path d="M0 0C5 -9 17 -8 15 0C17 8 5 9 0 0Z" className={c} />
    <path d="M-2 2L-9 14L-4 12L-1 16Z" className={c} /><path d="M2 2L9 14L4 12L1 16Z" className={c} /><circle r="3" className="vl-knot" />
  </g>
);
/** Gantungan: benang + hati kecil sebagai kait, sprite berayun di bawah. */
function Dang({ x, y0, len, n, w, a, k, rib }: { x: number; y0: number; len: number; n: string; w: number; a?: Anim; k: string; rib?: boolean }) {
  return (
    <g key={k} className="vl-sw" style={av({ t: 4.4, ...a })}>
      <path d={`M${f(x)} ${f(y0)}L${f(x)} ${f(y0 + len)}`} className={rib ? "vl-rib" : "vl-th"} />
      <Vi n={n} x={x} y={y0 + len - 2} w={w} c />
      <Heart x={x} y={y0 + 2} s={0.5} k={`${k}h`} beat={false} c="vl-h2" />
    </g>
  );
}
/** Sprite yang melayang/naik turun dengan halo lembut. */
const Float = ({ n, x, y, w, k, t = 4, d = 0, glow }: { n: string; x: number; y: number; w: number; k: string; t?: number; d?: number; glow?: string }) => (
  <g key={k} className="vl-bob" style={av({ t, d })}>{glow && <Halo x={x} y={y + vh(n, w) / 2} r={w * 0.75} c={glow} k={`${k}h`} a={{ d }} />}<Vi n={n} x={x} y={y} w={w} c /></g>
);

/** Pita satin: jalur merah muda mengkilap, simpul di sela-sela dan hati kecil yang berdenyut. */
function Ribbon({ cv, sz = 1, seed = 1 }: { cv: Cv; sz?: number; seed?: number }) {
  const r = rng(seed * 23 + 5), el: ReactNode[] = [];
  const step = 120 * sz, n = Math.max(2, Math.round(cv.len / step));
  for (let i = 0; i <= n; i++) {
    const [x, y] = cv.pt(i / n);
    el.push(<Bow key={`b${i}`} x={x} y={y} s={0.95 * sz} k={`b${i}`} c={i % 2 ? "vl-rb2" : "vl-rb3"} />);
    if (i < n) { const [qx, qy] = cv.pt((i + 0.5) / n); el.push(<Heart key={`h${i}`} x={qx} y={qy + 1} s={0.52 * sz} k={`h${i}`} c={i % 2 ? "vl-h1" : "vl-h2"} a={{ d: -r() * 2 }} />); }
  }
  return (
    <g>
      <path d={poly(cv.pts)} className="vl-rbd" strokeWidth={f(8 * sz)} />
      <path d={poly(cv.pts)} className="vl-rbl" strokeWidth={f(3 * sz)} />
      <path d={poly(cv.pts)} className="vl-rsh vl-flow" strokeWidth={f(1.4 * sz)} strokeDasharray={`${f(10 * sz)} ${f(16 * sz)}`} />
      {el}
    </g>
  );
}
/** Bendera hati yang berkibar (merah, merah muda, krem bergantian). */
function Hearts({ cv, n, sz = 1, seed = 1 }: { cv: Cv; n: number; sz?: number; seed?: number }) {
  const r = rng(seed * 41 + 9), el: ReactNode[] = [], cls = ["vl-h1", "vl-h3", "vl-h4", "vl-h2"];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, [x, y] = cv.pt(t), a = (cv.tan(t) * 180) / Math.PI;
    el.push(
      <g key={i} transform={`translate(${f(x)} ${f(y)}) rotate(${f(a)})`}>
        <g className="vl-flut" style={av({ t: 2.8 + r() * 1.2, d: -i * 0.35 })}>
          <path d={`M0 0V${f(7 * sz)}`} className="vl-th" /><g transform={`translate(0 ${f(15 * sz)}) scale(${f(1.25 * sz)})`}><path d={HP} className={cls[i % cls.length]} /><ellipse cx="-4" cy="-6" rx="2" ry="1.3" transform="rotate(-30 -4 -6)" className="vl-hl" /></g>
        </g>
      </g>,
    );
  }
  return <g><path d={poly(cv.pts)} className="vl-wire" strokeWidth={f(1.6 * sz)} />{el}</g>;
}
/** Untaian lampu kecil berwarna merah muda hangat; halo berkedip berurutan. */
function Lights({ cv, n, sz = 1, seq = "prwg", seed = 1, halo = 1 }: { cv: Cv; n: number; sz?: number; seq?: string; seed?: number; halo?: number }) {
  const r = rng(seed * 31 + 7), el: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, [x, y] = cv.pt(t), c = seq[i % seq.length], col = GLOW[c], dl = -(i * 0.3 + r() * 0.1);
    el.push(
      <g key={i} transform={`translate(${f(x)} ${f(y)}) scale(${f(sz)}) rotate(${f(-4 + r() * 8)})`}>
        <Halo x={0} y={11} r={16 * halo} c={c} a={{ t: 2.6, d: dl }} k="h" />
        <rect x="-2.4" y="-1" width="4.8" height="4.6" rx="1" className="vl-sock" />
        <path d="M-3.2 3.6C-6.6 8 -6.2 14 0 16C6.2 14 6.6 8 3.2 3.6Z" fill={col} className="vl-bulb" />
        <ellipse cx="-1.8" cy="8.6" rx="1.2" ry="2.4" className="vl-hl" transform="rotate(14 -1.8 8.6)" />
      </g>,
    );
  }
  return <g><path d={poly(cv.pts)} className="vl-wire" strokeWidth={f(1.6 * sz)} />{el}</g>;
}
/** Hati-hati kecil yang naik pelan sambil bergoyang. */
function Floaty({ n, w, h, seed = 1 }: { n: number; w: number; h: number; seed?: number }) {
  const r = rng(seed * 17 + 3), el: ReactNode[] = [], cls = ["vl-h1", "vl-h3", "vl-h2", "vl-h4"];
  for (let i = 0; i < n; i++) {
    const x = r() * w, s = 0.35 + r() * 0.55;
    el.push(<g key={i} transform={`translate(${f(x)} 0)`}><g className="vl-rise" style={av({ t: 14 + r() * 16, d: -r() * 26 }, { "--fh": `${h + 40}px` })}><g className="vl-drift" style={av({ t: 3 + r() * 4, d: -r() * 6 })}><g transform={`scale(${f(s)})`} className="vl-tw" style={av({ t: 3 + r() * 3, d: -r() * 3 })}><path d={HP} className={cls[i % 4]} opacity=".85" /></g></g></g></g>);
  }
  return <g>{el}</g>;
}
/** Awan merah muda yang melayang perlahan melintasi layar. */
const Cloud = ({ y, s, t, d, o = 0.7, k }: { y: number; s: number; t: number; d: number; o?: number; k: string }) => (
  <g key={k} className="vl-cloud" style={av({ t, d }, { "--cw": "1900px" })}>
    <g transform={`translate(-200 ${y}) scale(${s})`} opacity={o}><path d="M10 34C-6 34 -6 14 14 14C16 -4 44 -6 50 10C58 -2 84 2 82 20C98 18 100 38 80 34Z" className="vl-cl" /></g>
  </g>
);
/** Renda berombak (jalur depan tipis). */
function Lace({ w = 1600, r = 13, seed = 1 }: { w?: number; r?: number; seed?: number }) {
  const el: ReactNode[] = []; let d = "M0 0H" + w;
  const n = Math.ceil(w / (r * 2));
  for (let i = n - 1; i >= 0; i--) d += `A${r} ${r} 0 0 1 ${f(i * r * 2)} 0`;
  for (let i = 0; i < n; i++) if (i % 3 === 1) el.push(<circle key={i} cx={f(i * r * 2 + r)} cy={f(r * 0.4)} r="2.1" className="vl-lh" />);
  return <g key={seed}><path d={d + "Z"} className="vl-lace" /><path d={`M0 ${f(r)}`} fill="none" />{el}</g>;
}
const hillPath = (y: number, amp: number, seed: number, x0 = -40, x1 = 1640, bot = 260) => {
  const q = rng(seed), p: Pt[] = []; for (let x = x0; x <= x1; x += 80) p.push([x, y - Math.abs(Math.sin(x * 0.006 + seed)) * amp - q() * 6]);
  let d = `M${x0} ${bot}L${x0} ${f(p[0][1])}`; for (let i = 1; i < p.length; i++) { const [px, py] = p[i - 1], [qx, qy] = p[i], mx = (px + qx) / 2; d += `C${f(mx)} ${f(py)} ${f(mx)} ${f(qy)} ${f(qx)} ${f(qy)}`; }
  return d + `L${x1} ${bot}Z`;
};

/* ---------- lapisan depan: jalur tipis di padding atas ---------- */
const FRONT: Record<string, { n: number; sag: number }> = { dashboard: { n: 30, sag: 7 }, products: { n: 34, sag: 6 }, incoming: { n: 30, sag: 7 }, outgoing: { n: 28, sag: 8 }, history: { n: 32, sag: 6 }, finance: { n: 30, sag: 7 }, pos: { n: 32, sag: 6 }, sync: { n: 36, sag: 5 }, users: { n: 26, sag: 8 } };
export function valentineFront(view: string): ReactNode {
  const c = FRONT[view] ?? FRONT.dashboard, cv = curve(0, 20, 1600, 20, c.sag, 60), el: ReactNode[] = [];
  el.push(<Hearts key="f" cv={cv} n={c.n} sz={0.55} seed={view.length} />);
  el.push(<Lace key="lace" r={11} seed={view.length} />);
  [[210, 30], [690, 28], [1010, 32]].forEach(([x, y], i) => el.push(<Spark key={`s${i}`} x={x} y={y} s={0.5} a={{ d: -i * 0.9 }} k={`s${i}`} />));
  return el;
}

/* ---------- lapisan belakang (di bawah kartu): komposisi khas tiap menu ---------- */
type DL = [string, number, number, number];
export function valentineBack(view: string): ReactNode {
  const el: ReactNode[] = [], E = (n: ReactNode) => el.push(n);
  const hangs = (g: Cv, list: DL[], rib = false) => list.forEach(([n, x, len, w], i) => E(<Dang key={`d${i}`} k={`d${i}`} x={x} y0={g.at(x) + 4} len={len} n={n} w={w} a={{ d: -i * 0.8 }} rib={rib} />));
  if (view === "products") {
    const g = curve(720, 14, 1600, 20, 16, 50); E(<Ribbon key="g" cv={g} sz={0.8} seed={3} />);
    hangs(g, [["a-roses", 880, 18, 46], ["c-heart2", 990, 30, 34], ["b-lolli", 1100, 16, 30], ["c-heart3", 1210, 38, 34], ["a-roses", 1330, 20, 46], ["c-heart1", 1440, 26, 34]]);
    E(<Float key="hb" n="a-hotair" x={1546} y={g.at(1546) - 2} w={68} k="hb" t={5} glow="p" />);
    E(<Spark key="s1" x={950} y={106} s={0.9} k="s1" />); E(<Spark key="s2" x={1450} y={100} s={0.7} a={{ d: -1 }} k="s2" />);
  } else if (view === "incoming") {
    const g = curve(740, 14, 1600, 18, 14, 50); E(<Ribbon key="g" cv={g} sz={0.75} seed={6} />);
    hangs(g, [["a-envelope", 890, 24, 58], ["c-heart2", 1020, 36, 32], ["c-envelope", 1140, 18, 58], ["c-scroll", 1290, 28, 56]]);
    E(<g key="wg" className="vl-bob"><Vi n="a-wings" x={1500} y={-12} w={96} c /></g>);
    E(<Spark key="s1" x={800} y={100} s={0.9} k="s1" />); E(<Spark key="s2" x={1250} y={112} s={0.7} a={{ d: -1.2 }} k="s2" />);
  } else if (view === "outgoing") {
    E(<g key="be" className="vl-bob"><Vi n="b-bear" x={1390} y={-62} w={104} c /></g>); E(<g key="bu" className="vl-bob" style={av({ d: -1.2 })}><Vi n="b-bunny" x={1528} y={-60} w={86} c /></g>);
    E(<Dang key="tag" k="tag" x={1060} y0={8} len={26} n="b-sign" w={190} a={{ t: 5.4 }} rib />); E(<Dang key="g1" k="g1" x={850} y0={8} len={36} n="b-heartbox" w={52} a={{ d: -1 }} />); E(<Dang key="g2" k="g2" x={1260} y0={8} len={24} n="a-heartbox" w={46} a={{ d: -2 }} />);
    E(<Spark key="s1" x={790} y={96} s={0.9} k="s1" />); E(<Spark key="s2" x={1210} y={110} s={0.7} a={{ d: -1.4 }} k="s2" />);
  } else if (view === "history") {
    const g = curve(740, 12, 1600, 18, 14, 50); E(<Ribbon key="g" cv={g} sz={0.75} seed={5} />);
    hangs(g, [["b-dome", 900, 14, 46], ["c-heart4", 1060, 30, 34], ["b-dome", 1240, 20, 46], ["c-heart1", 1400, 34, 34]]);
    E(<Float key="lp" n="a-wings" x={1546} y={g.at(1546) + 10} w={80} k="lp" glow="g" />);
    E(<Spark key="s1" x={780} y={110} k="s1" />);
  } else if (view === "finance") {
    const g = curve(700, 12, 1600, 18, 20, 50); E(<Ribbon key="g" cv={g} sz={0.75} seed={9} />);
    hangs(g, [["b-goldheart", 820, 22, 42], ["c-rings", 960, 40, 56], ["b-goldheart", 1120, 24, 42], ["b-heart", 1280, 40, 38], ["c-rings", 1440, 26, 56]]);
    E(<Spark key="s1" x={900} y={116} k="s1" />); E(<Spark key="s2" x={1240} y={120} s={0.8} a={{ d: -1 }} k="s2" />);
  } else if (view === "pos") {
    const g = curve(720, 14, 1600, 18, 14, 50); E(<Ribbon key="g" cv={g} sz={0.75} seed={10} />);
    hangs(g, [["c-bag", 880, 20, 52], ["b-heartbox", 1030, 30, 48], ["c-bag", 1180, 22, 52], ["c-heartbox2", 1330, 28, 50], ["b-lolli", 1470, 20, 28]]);
    E(<Spark key="s1" x={950} y={110} k="s1" />);
  } else if (view === "sync") {
    const a = curve(700, 12, 1600, 120, 10, 50), b = curve(1600, 12, 700, 120, 10, 50); E(<Hearts key="a" cv={a} n={16} sz={0.85} seed={2} />); E(<Hearts key="b" cv={b} n={16} sz={0.85} seed={4} />);
    E(<g key="rg" className="vl-bob"><Halo x={1150} y={78} r={70} c="g" k="rh" /><Vi n="c-rings" x={1150} y={36} w={96} c /></g>);
  } else if (view === "users") {
    const g = curve(740, 12, 1600, 14, 14, 50); E(<Ribbon key="g" cv={g} sz={0.75} seed={4} />);
    hangs(g, [["b-bear", 880, 22, 72], ["a-cat", 1040, 40, 64], ["b-bunny", 1200, 20, 62], ["c-bear", 1340, 34, 68], ["b-bear", 1480, 24, 64]], true);
  } else {
    const g = curve(900, 10, 1600, 14, 10, 40); E(<Ribbon key="g" cv={g} sz={0.65} seed={6} />);
    hangs(g, [["c-heart2", 1080, 24, 30], ["a-bow", 1300, 18, 40], ["c-heart3", 1500, 28, 30]]);
    E(<Spark key="s1" x={1500} y={92} s={0.8} k="s1" />); E(<Spark key="s2" x={1350} y={80} s={0.6} a={{ d: -1 }} k="s2" />);
  }
  return el;
}

/* ---------- komposisi penuh (login / pratinjau tema) ---------- */
export function valentineHangFull(): ReactNode {
  const el: ReactNode[] = [], rc = curve(0, 56, 1600, 56, 16, 80), fc = curve(0, 26, 1600, 26, 12, 80), lc = curve(0, 90, 1600, 90, 14, 80);
  el.push(<Ribbon key="r" cv={rc} sz={1} seed={2} />);
  el.push(<Hearts key="f" cv={fc} n={34} sz={0.8} seed={3} />);
  el.push(<Lights key="l" cv={lc} n={32} sz={0.75} seq="prwg" seed={4} />);
  ([["a-envelope", 150, 18, 58], ["c-heart2", 400, 40, 36], ["b-bowcharm", 640, 14, 40], ["a-wings", 920, 30, 64], ["c-heart3", 1180, 36, 38], ["a-envelope", 1440, 20, 58]] as DL[]).forEach(([n, x, len, w], i) => el.push(<Dang key={`d${i}`} k={`d${i}`} x={x} y0={rc.at(x) + 5} len={len} n={n} w={w} a={{ t: 4.6 + (i % 3) * 0.6, d: -i * 0.8 }} />));
  ([["c-heart1", 260, 52, 34], ["b-lolli", 520, 36, 26], ["c-heart4", 790, 50, 34], ["c-heart1", 1060, 40, 34], ["b-lolli", 1320, 46, 26]] as DL[]).forEach(([n, x, len, w], i) => el.push(<Dang key={`s${i}`} k={`s${i}`} x={x} y0={rc.at(x) + 5} len={len} n={n} w={w} a={{ d: -i * 0.7 - 2 }} />));
  [[190, 150], [600, 150], [1170, 160], [1560, 150]].forEach(([x, y], i) => el.push(<Spark key={`sp${i}`} x={x} y={y} s={0.8} a={{ d: -i * 0.8 }} k={`sp${i}`} />));
  return el;
}

/* ---------- dasar halaman login ---------- */
export function valentineBase(): ReactNode {
  const g = 205, el: ReactNode[] = [], r = rng(33);
  el.push(<path key="h1" d={hillPath(168, 34, 2)} className="vl-hl2" />, <path key="h2" d={hillPath(g, 22, 5)} className="vl-hl1" />);
  const stand = (n: string, x: number, w: number, k: string, flip?: boolean) => <Vi key={k} n={n} x={x} y={g + 10 - vh(n, w)} w={w} c flip={flip} />;
  el.push(stand("a-arch", 250, 230, "ar"), stand("a-lamp", 60, 40, "l1"), stand("a-roses", 430, 56, "r1"), stand("a-cat", 480, 64, "ct"));
  el.push(stand("a-bridge", 760, 210, "br"), stand("a-lamp", 1060, 40, "l2"));
  el.push(stand("a-bike", 1180, 170, "bk"), stand("a-bouquet", 1340, 76, "bq"), stand("a-lamp", 1450, 44, "l3"), stand("a-gift", 1530, 84, "gf"));
  [[60, 100], [1060, 100], [1450, 100]].forEach(([x, y], i) => el.push(<Halo key={`lh${i}`} x={x} y={y + 4} r={34} c="g" a={{ t: 3.4, d: -i }} k={`lh${i}`} />));
  [[360, 170], [640, 160], [980, 150], [1240, 120]].forEach(([x, y], i) => el.push(<Heart key={`bh${i}`} x={x} y={y} s={0.9} k={`bh${i}`} a={{ d: -i * 0.4 }} c={i % 2 ? "vl-h2" : "vl-h1"} />));
  for (let i = 0; i < 12; i++) el.push(<Heart key={`fl${i}`} x={30 + i * 135 + r() * 60} y={g + 18 + r() * 14} s={0.45 + r() * 0.3} k={`fl${i}`} c={i % 2 ? "vl-h3" : "vl-h4"} beat={false} />);
  el.push(<Floaty key="fh" n={14} w={1600} h={240} seed={5} />);
  return el;
}

/* ---------- latar di belakang UI ---------- */
type Spec =
  | { k: "ribbon"; c: [number, number, number, number, number]; sz?: number; at?: DL[]; seed?: number }
  | { k: "hearts"; c: [number, number, number, number, number]; n: number; sz?: number }
  | { k: "lights"; c: [number, number, number, number, number]; n: number; sz?: number; seq?: string }
  | { k: "sprite"; n: string; x: number; y: number; w: number; a?: Anim; bob?: boolean; glow?: string };
const BD: Record<string, Spec[]> = {
  dashboard: [
    { k: "ribbon", c: [-40, 170, 1640, 130, 70], sz: 1.25, seed: 1, at: [["a-wings", 330, 20, 120], ["b-bowcharm", 650, 20, 70], ["a-envelope", 1010, 30, 110], ["c-heart2", 1300, 40, 70]] },
    { k: "sprite", n: "a-hotair", x: 820, y: 70, w: 130, a: { t: 6 }, glow: "p" },
    { k: "lights", c: [-40, 640, 1640, 690, 90], n: 38, sz: 1.5, seq: "prwg" },
    { k: "hearts", c: [118, -20, 80, 560, 8], n: 14, sz: 1.2 }, { k: "sprite", n: "a-balloons", x: 70, y: 520, w: 100, a: { t: 5 }, glow: "p" },
    { k: "hearts", c: [1490, -20, 1530, 500, 8], n: 12, sz: 1.2 }, { k: "sprite", n: "c-hballoon", x: 1530, y: 480, w: 84, a: { t: 5 }, glow: "r" },
  ],
  products: [
    { k: "ribbon", c: [-40, 120, 1640, 150, 50], sz: 1.2, seed: 2, at: [["a-roses", 260, 36, 96], ["c-heart3", 640, 50, 64], ["a-roses", 1020, 36, 96], ["c-heart2", 1400, 50, 64]] },
    { k: "ribbon", c: [-40, 760, 1640, 760, 80], sz: 1.25, seed: 4, at: [["b-lolli", 300, 14, 50], ["c-heart1", 800, 32, 70], ["b-lolli", 1250, 16, 50]] },
    { k: "hearts", c: [-40, -10, 1640, 840, 0], n: 38, sz: 1.1 }, { k: "hearts", c: [1640, -10, -40, 840, 0], n: 38, sz: 1.1 },
    { k: "sprite", n: "b-wreath", x: 800, y: 340, w: 200, a: { t: 6 }, glow: "p" },
  ],
  incoming: [
    { k: "ribbon", c: [-40, 130, 1640, 160, 60], sz: 1.2, seed: 6, at: [["a-envelope", 300, 40, 120], ["c-envelope", 700, 30, 120], ["c-scroll", 1100, 36, 110], ["a-envelope", 1450, 40, 120]] },
    { k: "lights", c: [-40, 700, 1640, 690, 80], n: 38, sz: 1.4, seq: "wprg" },
    { k: "sprite", n: "a-wings", x: 1380, y: 640, w: 200, a: { t: 4.2 }, glow: "g" }, { k: "sprite", n: "a-cat", x: 240, y: 700, w: 130, bob: true }, { k: "sprite", n: "c-bag", x: 1050, y: 700, w: 120 },
  ],
  outgoing: [
    { k: "hearts", c: [1340, -20, 1340, 940, 0], n: 22, sz: 1.2 }, { k: "ribbon", c: [-40, 700, 1640, 700, 0], sz: 1.1, seed: 5 },
    { k: "sprite", n: "b-gifts", x: 1400, y: 560, w: 250, a: { t: 4.2 } },
    { k: "lights", c: [-40, 120, 1640, 150, 70], n: 36, sz: 1.4, seq: "rpwr" },
    { k: "sprite", n: "b-bear", x: 250, y: 720, w: 160, bob: true }, { k: "sprite", n: "b-heartbox", x: 1000, y: 730, w: 150 },
  ],
  history: [
    { k: "ribbon", c: [-40, 140, 1640, 140, 50], sz: 1.2, seed: 5, at: [["b-dome", 300, 36, 110], ["b-dome", 1100, 36, 110], ["a-wings", 700, 30, 110]] },
    { k: "lights", c: [-40, 540, 1640, 570, 70], n: 38, sz: 1.4, seq: "gpgw" },
    { k: "sprite", n: "a-lamp", x: 1420, y: 330, w: 90 }, { k: "sprite", n: "a-bike", x: 190, y: 620, w: 300 },
  ],
  finance: [
    { k: "ribbon", c: [-40, 160, 1640, 190, 60], sz: 1.2, seed: 9, at: [["b-goldheart", 220, 46, 80], ["c-rings", 520, 60, 110], ["b-goldheart", 820, 36, 80], ["c-rings", 1120, 70, 110], ["b-goldheart", 1420, 50, 80]] },
    { k: "ribbon", c: [-40, 620, 1640, 600, 80], sz: 1.2, seed: 6, at: [["b-heart", 400, 16, 80], ["b-goldheart", 1000, 40, 80]] },
    { k: "sprite", n: "c-jar", x: 1470, y: 560, w: 120, a: { t: 6 }, glow: "g" },
  ],
  pos: [
    { k: "ribbon", c: [-40, 150, 1640, 150, 60], sz: 1.2, seed: 10, at: [["c-bag", 300, 40, 110], ["b-heartbox", 760, 50, 100], ["c-bag", 1200, 40, 110]] },
    { k: "lights", c: [-40, 660, 1640, 660, 70], n: 38, sz: 1.4, seq: "prwg" },
    { k: "sprite", n: "c-cake", x: 1400, y: 600, w: 190 }, { k: "sprite", n: "a-cupcake", x: 200, y: 650, w: 120 },
  ],
  sync: [
    { k: "hearts", c: [-40, 80, 1640, 760, 40], n: 46, sz: 1.2 }, { k: "hearts", c: [-40, 760, 1640, 80, 40], n: 46, sz: 1.2 },
    { k: "sprite", n: "c-rings", x: 800, y: 330, w: 250, a: { t: 7 }, glow: "g" },
    { k: "lights", c: [-40, 440, 1640, 440, 30], n: 36, sz: 1.3, seq: "rgpw" },
  ],
  users: [
    { k: "ribbon", c: [-40, 150, 1640, 150, 60], sz: 1.2, seed: 4, at: [["b-bear", 300, 56, 140], ["a-cat", 640, 80, 130], ["b-bunny", 980, 56, 130], ["c-bear", 1320, 70, 140]] },
    { k: "lights", c: [-40, 640, 1640, 650, 80], n: 38, sz: 1.4, seq: "prgw" },
    { k: "sprite", n: "a-balloons", x: 1450, y: 540, w: 140, a: { t: 5.5 }, glow: "p" },
  ],
};
export function ValentineBackdrop({ view = "dashboard", className = "" }: { view?: string; className?: string }) {
  const ready = useClientOnly();
  if (!ready) return null;
  const el: ReactNode[] = [];
  el.push(<path key="hl" d={hillPath(880, 26, view.length + 2, -40, 1640, 960)} className="vl-bhl" />);
  el.push(<Cloud key="c1" y={30 + (view.length % 3) * 30} s={1.5} t={150} d={-20} k="c1" />, <Cloud key="c2" y={460} s={1.9} t={190} d={-90} o={0.5} k="c2" />);
  (BD[view] ?? BD.dashboard).forEach((s, i) => {
    if (s.k === "ribbon") {
      const cv = curve(...s.c, 70); el.push(<Ribbon key={`p${i}`} cv={cv} sz={s.sz} seed={s.seed ?? i} />);
      s.at?.forEach(([n, x, len, ww], j) => el.push(<Dang key={`a${i}-${j}`} k={`a${i}-${j}`} x={x} y0={cv.at(x) + 5} len={len} n={n} w={ww} a={{ d: -(i + j) * 0.9 }} rib />));
    } else if (s.k === "lights") el.push(<Lights key={`l${i}`} cv={curve(...s.c, 90)} n={s.n} sz={s.sz} seq={s.seq} seed={i + 2} />);
    else if (s.k === "hearts") el.push(<Hearts key={`f${i}`} cv={curve(...s.c, 80)} n={s.n} sz={s.sz} seed={i + 1} />);
    else {
      const h = vh(s.n, s.w);
      el.push(<g key={`s${i}`} className={s.bob ? "vl-bob" : "vl-sw"} style={av(s.a)}>{s.glow && <Halo x={s.x} y={s.y + h * 0.5} r={s.w * 0.8} c={s.glow} k={`sg${i}`} />}<Vi n={s.n} x={s.x} y={s.y} w={s.w} c /></g>);
    }
  });
  [[210, 90], [700, 360], [1180, 300], [440, 520], [1350, 780]].forEach(([x, y], i) => el.push(<Spark key={`sp${i}`} x={x} y={y} s={1.2} a={{ d: -i * 0.9 }} k={`sp${i}`} />));
  return (
    <div className={`hw-bd vl-bd ${className}`} aria-hidden="true">
      <svg className="dc" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" focusable="false"><ValentineDefs />{el}<Floaty n={34} w={1600} h={900} seed={view.length} /></svg>
    </div>
  );
}
