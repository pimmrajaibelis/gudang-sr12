import type { CSSProperties } from "react";

const SLICES = 40;
const RATIO = "2000 / 383"; // lebar / tinggi gambar foliage.webp
const rnd = (i: number) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };

/**
 * Hiasan semak/rumput yang bergoyang tertiup angin.
 * Gambar dipotong jadi 40 irisan vertikal; tiap irisan miring (skew) dari pangkalnya dengan jeda berbeda,
 * sehingga hembusan angin terlihat merambat dari kiri ke kanan. Pangkal rumput tetap menempel di tanah.
 */
export default function WindGrass({ className = "" }: { className?: string }) {
  return (
    <div className={`wg ${className}`} style={{ aspectRatio: RATIO }} aria-hidden="true">
      {Array.from({ length: SLICES }, (_, i) => (
        <span key={i} className="wg-s" style={{ "--i": i, "--r": rnd(i).toFixed(3) } as CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/decor/foliage.webp" alt="" draggable={false} />
        </span>
      ))}
    </div>
  );
}
