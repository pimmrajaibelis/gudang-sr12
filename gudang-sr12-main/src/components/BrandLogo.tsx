import type { CSSProperties } from "react";

/**
 * Logo SR12 KHALIFA satu warna: PNG transparan dipakai sebagai mask, warnanya dari --logo-c
 * (ikut tema warna; lihat palettes.css). Tema default tetap hijau asli logo (#407159).
 */
export default function BrandLogo({ src = "/brand/logo-sr12-khalifa.png", className = "", label = "SR12 Khalifa" }: { src?: string; className?: string; label?: string }) {
  const style = { WebkitMaskImage: `url(${src})`, maskImage: `url(${src})` } as CSSProperties;
  return <span role="img" aria-label={label} className={`brand-tint ${className}`} style={style} />;
}
