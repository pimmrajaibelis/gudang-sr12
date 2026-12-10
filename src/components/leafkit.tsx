import { useSyncExternalStore } from "react";

/** Alat gambar bersama untuk hiasan daun (LeafBorder, VineHang). */
const noopSubscribe = () => () => {};
/**
 * false saat render di server dan saat hidrasi, true setelahnya.
 * Dipakai agar SVG dekorasi hanya digambar di browser: Math.sin/cos/atan2 bisa beda di digit terakhir antara Node
 * dan browser, sehingga atribut path "d" ikut beda dan memicu hydration mismatch.
 */
export function useClientOnly() { return useSyncExternalStore(noopSubscribe, () => true, () => false); }
export function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const f = (n: number) => n.toFixed(1);

export function Leaf({ x, y, a, len, wid, cls }: { x: number; y: number; a: number; len: number; wid: number; cls: string }) {
  const d = `M0 0C${f(wid)} ${f(-len * 0.28)} ${f(wid * 0.8)} ${f(-len * 0.74)} 0 ${f(-len)}C${f(-wid * 0.8)} ${f(-len * 0.74)} ${f(-wid)} ${f(-len * 0.28)} 0 0Z`;
  return (
    <g transform={`translate(${f(x)} ${f(y)}) rotate(${f(a)})`}>
      <path d={d} className={cls} />
      <path d={`M0 ${f(-len * 0.06)}L0 ${f(-len * 0.8)}`} className="lf-v" />
    </g>
  );
}

