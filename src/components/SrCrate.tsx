"use client";
import { useId } from "react";


const OUT = "#2c4a3b";
const NAVY = "#1f3a78";
type GmKey = "original" | "gold" | "strawberry" | "cokelat";
const GM: Record<GmKey, { label: string; body: string; shade: string; ribbon: string }> = {
  original: { label: "Original", body: "#7cc2f0", shade: "#4f9fd6", ribbon: "#2f7fd0" },
  gold: { label: "Gold", body: "#f7c948", shade: "#d9a21e", ribbon: "#c98a12" },
  strawberry: { label: "Strawberry", body: "#f7a1ba", shade: "#d9688c", ribbon: "#d94a78" },
  cokelat: { label: "Cokelat", body: "#9a6540", shade: "#6f4529", ribbon: "#5a3320" },
};
/** Seni isi tiap rasa Go Milku (gambar menjelaskan rasanya, bukan hanya tulisan). */
function GmArt({ k }: { k: GmKey }) {
  if (k === "original") return (
    <g strokeWidth="1.6">
      <path d="M-14 -40 Q-12 -58 -7 -50 Q-4 -66 0 -52 Q4 -64 7 -50 Q12 -56 14 -40 Q0 -34 -14 -40Z" fill="#fff" />
      <circle cx="-17" cy="-54" r="2.2" fill="#fff" /><circle cx="17" cy="-58" r="1.8" fill="#fff" /><circle cx="19" cy="-47" r="1.4" fill="#fff" />
    </g>
  );
  if (k === "gold") return (
    <g strokeWidth="1.6">
      <circle cy="-52" r="15.5" fill="#ffe27a" />
      <path d="M0 -64 3.6 -55.6 12.4 -55 5.6 -49 7.8 -40.4 0 -45.2 -7.8 -40.4 -5.6 -49 -12.4 -55 -3.6 -55.6Z" fill="#f5a623" strokeWidth="1" />
    </g>
  );
  if (k === "strawberry") return (
    <g strokeWidth="1.6">
      <path d="M0 -35 C-17 -43 -18 -62 -6 -64 Q0 -62 6 -64 C18 -62 17 -43 0 -35Z" fill="#e53b52" />
      <path d="M-8 -64 L-3.5 -71.5 0 -65 3.5 -71.5 8 -64 Q0 -60 -8 -64Z" fill="#4caf50" strokeWidth="1.2" />
      <g fill="#ffe9a8" stroke="none"><circle cx="-6" cy="-54" r="1" /><circle cx="2" cy="-57" r="1" /><circle cx="7" cy="-51" r="1" /><circle cx="-2" cy="-47" r="1" /><circle cx="-8" cy="-46" r="1" /></g>
    </g>
  );
  return (
    <g strokeWidth="1.6">
      <rect x="-15.5" y="-63" width="31" height="23" rx="3" fill="#7a4527" />
      <path d="M-5 -63V-40M5 -63V-40M-15.5 -51.5H15.5" fill="none" stroke="#4a2814" strokeWidth="1.1" />
      <path d="M-13 -60H-7M-3 -60H3" stroke="#b9794a" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    </g>
  );
}
/** Kantong Go Milku berdiri (ukuran di kemasan mengikuti data stok: 600 gram / 200 gram). */
function GoMilku({ k, x, y, rot, size }: { k: GmKey; x: number; y: number; rot: number; size: string }) {
  const c = GM[k]; const w = 62; const h = 118; const hw = w / 2; const top = -h + 10;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} strokeWidth="2.6">
      <path d={`M${-hw} ${top} H${hw} Q${hw + 3} ${-h / 2} ${hw - 2} -4 Q${hw - 3} 0 ${hw - 8} 0 H${-hw + 8} Q${-hw + 3} 0 ${-hw + 2} -4 Q${-hw - 3} ${-h / 2} ${-hw} ${top}Z`} fill={c.body} />
      <path d={`M${hw - 7} ${top} H${hw} Q${hw + 3} ${-h / 2} ${hw - 2} -4 Q${hw - 3} 0 ${hw - 8} 0 H${hw - 11} Q${hw - 4} ${-h / 2} ${hw - 7} ${top}Z`} fill={c.shade} stroke="none" />
      <rect x={-hw} y={-h} width={w} height="10" rx="2" fill={c.shade} />
      <path d={Array.from({ length: 9 }, (_, i) => `M${-hw + 4 + i * 6.7} ${-h + 2}V${-h + 8}`).join("")} fill="none" strokeWidth="1.1" opacity=".55" />
      <rect x="-13" y="-102" width="26" height="11" rx="3" fill={NAVY} strokeWidth="1.6" />
      <text x="0" y="-94" textAnchor="middle" fontSize="7.6" fontWeight="700" fill="#fff" stroke="none">SR12</text>
      <text x="0" y="-80" textAnchor="middle" fontSize="13.5" fontWeight="700" fill={NAVY} stroke="#fff" strokeWidth="2.8" paintOrder="stroke" strokeLinejoin="round">GoMilku</text>
      <GmArt k={k} />
      <rect x={-hw + 4} y="-36" width={w - 8} height="22" rx="4" fill={c.ribbon} strokeWidth="1.8" />
      <text x="0" y="-26" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#fff" stroke="none">{c.label}</text>
      <text x="0" y="-17.4" textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff" stroke="none" opacity=".92">{size}</text>
    </g>
  );
}
const Hex = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <path d="M0 -5 L4.3 -2.5 V2.5 L0 5 L-4.3 2.5 V-2.5Z" transform={`translate(${x} ${y}) scale(${s})`} fill="#f7c948" strokeWidth="1.1" />;

/**
 * Peti gudang terbuka berisi produk SR12 (Go Milku 4 rasa, Maxi Propolis, Serum Retinol, Pasta Gigi,
 * Sari Kurma, Salimah Slim, Glowmill). Tiap kemasan digambar sesuai isinya (ilustrasi rasa/bahan + ukuran
 * dari data stok), bukan sekadar nama. Gambar dekoratif: para maskot berdiri di depannya.
 */
export default function SrCrate({ className = "" }: { className?: string }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className={`lg-crate ${className}`} viewBox="-34 70 708 352" aria-hidden="true" focusable="false" fontFamily="Fredoka, 'Baloo 2', Nunito, system-ui, sans-serif">
<defs>
<filter id={`${u}stk`} filterUnits="userSpaceOnUse" x="-30" y="-30" width="700" height="480">
<feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="d"/>
<feFlood floodColor="#fffaf0"/>
<feComposite in2="d" operator="in" result="w"/>
<feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<symbol id={`${u}leaf`} overflow="visible">
<path d="M0 0 C28 -14 32 -54 0 -82 C-32 -54 -28 -14 0 0Z" stroke="#2c4a3b" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
<path d="M0 -6 V-62 M0 -30 L-11 -42 M0 -42 L11 -54" fill="none" stroke="#2c4a3b" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
</symbol>
<g id={`${u}kface`}>
<ellipse cx="-12" cy="0" rx="3.6" ry="4.6" fill="#2c4a3b"/><ellipse cx="12" cy="0" rx="3.6" ry="4.6" fill="#2c4a3b"/>
<circle cx="-11" cy="-1.8" r="1.3" fill="#fff"/><circle cx="13" cy="-1.8" r="1.3" fill="#fff"/>
<ellipse cx="-21" cy="8" rx="5.5" ry="3.3" fill="#ff8fa3" opacity=".9"/><ellipse cx="21" cy="8" rx="5.5" ry="3.3" fill="#ff8fa3" opacity=".9"/>
<path d="M-6 6 Q0 17 6 6 Z" fill="#d4504a" stroke="#2c4a3b" strokeWidth="2" strokeLinejoin="round"/>
</g>
<path id={`${u}spark`} d="M0 -11 Q2 -3 11 0 Q2 3 0 11 Q-2 3 -11 0 Q-2 -3 0 -11Z"/>
<path id={`${u}hex`} d="M0 -17 L15 -8.5 L15 8.5 L0 17 L-15 8.5 L-15 -8.5Z"/>
<g id={`${u}fist`}><circle r="9" fill="#fff" stroke="#2c4a3b" strokeWidth="3"/><path d="M-4 -3 Q0 -6 4 -3 M-4 1 Q0 -2 4 1" fill="none" stroke="#2c4a3b" strokeWidth="1.6" strokeLinecap="round"/></g>
</defs>
<ellipse cx="320" cy="424" rx="300" ry="12" fill="#173326" opacity=".28"/>
<g filter={`url(#${u}stk)`} stroke="#2c4a3b" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
<use href={`#${u}leaf`} fill="#86c795" transform="translate(72 300) rotate(-34) scale(1.6)"/><use href={`#${u}leaf`} fill="#5e9f74" transform="translate(66 330) rotate(-62) scale(1.2)"/><use href={`#${u}leaf`} fill="#a6d9a8" transform="translate(92 250) rotate(-14) scale(1.0)"/>
<use href={`#${u}leaf`} fill="#86c795" transform="translate(568 300) rotate(36) scale(1.6)"/><use href={`#${u}leaf`} fill="#5e9f74" transform="translate(574 332) rotate(62) scale(1.2)"/><use href={`#${u}leaf`} fill="#a6d9a8" transform="translate(550 250) rotate(16) scale(1.0)"/>
<use href={`#${u}hex`} fill="#ffd36b" transform="translate(112 118)"/><use href={`#${u}hex`} fill="#ffc24a" transform="translate(86 146) scale(.8)"/><use href={`#${u}hex`} fill="#ffd36b" transform="translate(526 112) scale(.7)"/>
<path d="M90 318 L44 246 L104 224 L132 318Z" fill="#dca66b"/><path d="M552 318 L598 246 L538 224 L510 318Z" fill="#dca66b"/>
<rect x="100" y="248" width="440" height="80" rx="8" fill="#c08f58"/>
<g strokeWidth="2.6">
{/* Sari Kurma 350 gram: toples dengan gambar kurma */}
<g transform="translate(118 340) scale(.84)">
<rect x="-52" y="-108" width="104" height="108" rx="20" fill="#a8642f"/>
<rect x="-46" y="-136" width="92" height="30" rx="9" fill="#3b2416"/>
<path d="M-30 -132V-110M-15 -132V-110M0 -132V-110M15 -132V-110M30 -132V-110" fill="none" strokeWidth="1.6" opacity=".55"/>
<rect x="-44" y="-96" width="88" height="80" rx="12" fill="#fbeccb"/>
<ellipse cx="-14" cy="-74" rx="12" ry="8" fill="#6b3a1f" transform="rotate(-24 -14 -74)"/><ellipse cx="-17" cy="-77" rx="4" ry="2" fill="#b27a4a" stroke="none" transform="rotate(-24 -17 -77)"/>
<ellipse cx="6" cy="-72" rx="12" ry="8" fill="#7c4526" transform="rotate(16 6 -72)"/><ellipse cx="3" cy="-75" rx="4" ry="2" fill="#b27a4a" stroke="none" transform="rotate(16 3 -75)"/>
<path d="M18 -78 Q30 -96 38 -80 Q28 -78 18 -78Z" fill="#6fbf5a" strokeWidth="1.6"/>
<text x="0" y="-40" textAnchor="middle" fontSize="15" fontWeight="700" fill="#7a3d18" stroke="none">Sari Kurma</text>
<rect x="-24" y="-33" width="48" height="13" rx="6.5" fill="#7a3d18" strokeWidth="1.4"/>
<text x="0" y="-23.2" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff" stroke="none">350 gram</text>
</g>
{/* Maxi Propolis 10 ml: botol kaca amber dengan pipet */}
<g transform="translate(188 330) rotate(-9)">
<rect x="-9" y="-214" width="18" height="36" rx="9" fill="#2b2b2b"/>
<rect x="-16" y="-184" width="32" height="14" rx="3" fill="#cfd4d8"/>
<path d="M-12 -170 H12 V-162 Q30 -160 30 -146 V-10 Q30 0 20 0 H-20 Q-30 0 -30 -10 V-146 Q-30 -160 -12 -162Z" fill="#a8641c"/>
<path d="M-24 -146 V-40" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".35" fill="none"/>
<rect x="-26" y="-130" width="52" height="92" rx="6" fill="#fff4d6"/>
<Hex x={-13} y={-116} /><Hex x={-3} y={-110} s={.9} /><Hex x={-8} y={-102} s={.8} />
<ellipse cx="13" cy="-110" rx="6" ry="4.4" fill="#f7c948" strokeWidth="1.2"/><path d="M11 -114V-106M15 -114V-106" stroke="#2c4a3b" strokeWidth="1.3" fill="none"/><ellipse cx="11" cy="-116" rx="3.2" ry="2" fill="#fff" strokeWidth=".9"/><ellipse cx="16" cy="-116" rx="3.2" ry="2" fill="#fff" strokeWidth=".9"/>
<text x="0" y="-86" textAnchor="middle" fontSize="12" fontWeight="700" fill="#7a3d18" stroke="none">MAXI</text>
<text x="0" y="-72" textAnchor="middle" fontSize="10" fontWeight="700" fill="#7a3d18" stroke="none">PROPOLIS</text>
<text x="0" y="-58" textAnchor="middle" fontSize="7.6" fontWeight="700" fill="#a8641c" stroke="none">SR12 HERBAL</text>
<rect x="-14" y="-52" width="28" height="11" rx="5.5" fill="#7a3d18" strokeWidth="1.2"/>
<text x="0" y="-43.6" textAnchor="middle" fontSize="7.8" fontWeight="700" fill="#fff" stroke="none">10 ml</text>
</g>
{/* Go Milku: baris belakang (600 gram) */}
<GoMilku k="original" x={250} y={314} rot={-3} size="600 gram" />
<GoMilku k="gold" x={338} y={314} rot={3} size="600 gram" />
{/* Serum Retinol: botol kaca dengan pipet dan tetes serum */}
<g transform="translate(458 330) rotate(5) scale(.9)">
<rect x="-9" y="-176" width="18" height="34" rx="9" fill="#2b2b2b"/>
<rect x="-17" y="-148" width="34" height="14" rx="3" fill="#d9b25c"/>
<path d="M-14 -134 H14 V-126 Q30 -124 30 -110 V-10 Q30 0 20 0 H-20 Q-30 0 -30 -10 V-110 Q-30 -124 -14 -126Z" fill="#e5594f"/>
<path d="M-24 -108 V-40" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".35" fill="none"/>
<rect x="-25" y="-100" width="50" height="76" rx="6" fill="#fde6e0"/>
<path d="M0 -94 Q-7 -83 -7 -78 A7 7 0 0 0 7 -78 Q7 -83 0 -94Z" fill="#e5594f" strokeWidth="1.3"/>
<text x="0" y="-60" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#b33a33" stroke="none">RETINOL</text>
<text x="0" y="-47" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#b33a33" stroke="none">SERUM</text>
<text x="0" y="-34" textAnchor="middle" fontSize="7.4" fontWeight="700" fill="#8a2a24" stroke="none">SR12</text>
</g>
{/* Pasta Gigi: tube dengan ikon gigi dan daun mint */}
<g transform="translate(534 332) rotate(9) scale(.92)">
<path d="M-31 0 L-28 -172 Q0 -186 28 -172 L31 0 Z" fill="#fffaf0"/>
<path d="M-28 -6 H28 M-28 -12 H28 M-28 -18 H28" stroke="#2c4a3b" strokeWidth="1.2" opacity=".45" fill="none"/>
<rect x="-17" y="-206" width="34" height="36" rx="7" fill="#fff"/>
<path d="M-8 -203V-173M0 -203V-173M8 -203V-173" fill="none" strokeWidth="1.6"/>
<circle cx="0" cy="-142" r="17" fill="#6dc5b0" strokeWidth="1.8"/>
<path d="M-8 -149 Q-8 -156 -2 -154 Q0 -153 2 -154 Q8 -156 8 -149 Q8 -142 5.5 -134 Q3.5 -132 2.5 -138 Q0 -141 -2.5 -138 Q-3.5 -132 -5.5 -134 Q-8 -142 -8 -149Z" fill="#fff" strokeWidth="1.4"/>
<path d="M14 -156 Q24 -166 28 -154 Q20 -150 14 -156Z" fill="#6fbf5a" strokeWidth="1.3"/>
<path d="M-27 -92 H27" fill="none" stroke="#6dc5b0" strokeWidth="9"/>
<text x="0" y="-106" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#2c4a3b" stroke="none">PASTA GIGI</text>
<text x="0" y="-86.5" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff" stroke="none">SR12</text>
<text x="0" y="-70" textAnchor="middle" fontSize="8" fontWeight="700" fill="#2c4a3b" stroke="none">HERBAL</text>
</g>
{/* Go Milku: baris depan (200 gram) */}
<GoMilku k="strawberry" x={294} y={322} rot={-2} size="200 gram" />
<GoMilku k="cokelat" x={382} y={322} rot={2} size="200 gram" />
{/* Glowmill 100 gram: kantong dengan ikon kilau */}
<g transform="translate(430 348) rotate(-8) scale(.6)">
<path d="M-42 0 L-38 -104 Q0 -116 38 -104 L42 0 Z" fill="#f4a6c6"/>
<path d="M-38 -96 Q0 -108 38 -96" fill="none" strokeWidth="2"/>
<path d="M-38 -104 L-34 -112 L-26 -104 L-18 -112 L-10 -104 L-2 -112 L6 -104 L14 -112 L22 -104 L30 -112 L38 -104" fill="#f4a6c6" strokeWidth="2.2"/>
<circle cx="0" cy="-74" r="17" fill="#fff" strokeWidth="1.8"/>
<path d="M0 -88 Q2 -77 13 -74 Q2 -71 0 -60 Q-2 -71 -13 -74 Q-2 -77 0 -88Z" fill="#ffd36b" strokeWidth="1.3"/>
<path d="M22 -92 Q23 -88 27 -87 Q23 -86 22 -82 Q21 -86 17 -87 Q21 -88 22 -92Z" fill="#fff" strokeWidth="1"/>
<text x="0" y="-42" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#8a1f4a" stroke="none">GLOWMILL</text>
<rect x="-20" y="-35" width="40" height="12" rx="6" fill="#8a1f4a" strokeWidth="1.2"/>
<text x="0" y="-26" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff" stroke="none">100 gram</text>
</g>
{/* Salimah Slim 60 butir: botol kapsul */}
<g transform="translate(502 350) scale(.7)">
<rect x="-36" y="-118" width="72" height="118" rx="16" fill="#cfe9b5"/>
<rect x="-26" y="-148" width="52" height="34" rx="7" fill="#fff"/>
<path d="M-16 -144V-118M-6 -144V-118M4 -144V-118M14 -144V-118" fill="none" strokeWidth="1.5" opacity=".5"/>
<rect x="-31" y="-100" width="62" height="78" rx="8" fill="#fff"/>
<circle cx="0" cy="-82" r="12" fill="#e4f3d3" strokeWidth="1.6"/><path d="M-12 -82 H12" stroke="#3f7a5a" strokeWidth="1.6" fill="none"/><path d="M-6 -88 V-82M0 -91 V-82M6 -88 V-82" stroke="#3f7a5a" strokeWidth="1.3" fill="none"/>
<text x="0" y="-60" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#2f5f46" stroke="none">SALIMAH</text>
<text x="0" y="-45" textAnchor="middle" fontSize="14" fontWeight="700" fill="#2f5f46" stroke="none">SLIM</text>
<rect x="-20" y="-38" width="40" height="12" rx="6" fill="#3f7a5a" strokeWidth="1.2"/>
<text x="0" y="-29" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff" stroke="none">60 butir</text>
</g>
</g>
<rect x="90" y="316" width="460" height="104" rx="14" fill="#e6b077"/>
<rect x="90" y="316" width="460" height="18" rx="7" fill="#f2d19a"/>
</g>
<g filter={`url(#${u}stk)`} fill="#fff3b8"><use href={`#${u}spark`} transform="translate(40 120) scale(1.2)"/><use href={`#${u}spark`} fill="#ffd36b" transform="translate(604 150) scale(1.1)"/><use href={`#${u}spark`} transform="translate(320 26)"/></g>
    </svg>
  );
}
