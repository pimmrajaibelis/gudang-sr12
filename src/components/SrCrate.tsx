"use client";
import { useId } from "react";

/**
 * Peti gudang terbuka berisi semua produk SR12 (Go Milku, Maxi Propolis, Serum Retinol, Pasta Gigi,
 * Sari Kurma, Salimah Slim, Glow Mill). Gambar dekoratif: lima maskot berdiri di depannya.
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
<path d="M90 300 L44 246 L104 224 L132 300Z" fill="#dca66b"/><path d="M552 300 L598 246 L538 224 L510 300Z" fill="#dca66b"/>
<rect x="100" y="248" width="440" height="62" rx="8" fill="#c08f58"/>
<g transform="translate(176 312) rotate(-9)">
<path d="M-34 -150 L-34 -10 Q-34 0 -24 0 H24 Q34 0 34 -10 V-150Z" fill="#4b3326"/>
<rect x="-17" y="-186" width="34" height="40" rx="6" fill="#3a281d"/>
<rect x="-23" y="-212" width="46" height="28" rx="7" fill="#f0b94a"/>
<path d="M-12 -208V-188M0 -208V-188M12 -208V-188" fill="none" strokeWidth="2"/>
<rect x="-30" y="-126" width="60" height="104" rx="9" fill="#f7cf63"/>
<use href={`#${u}kface`} transform="translate(0 -102) scale(.78)"/>
<text x="0" y="-62" textAnchor="middle" fontSize="14" fontWeight="700" fill="#5a3a1c" stroke="none">Maxi</text>
<text x="0" y="-42" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#5a3a1c" stroke="none">Propolis</text>
</g>
<g transform="translate(262 312) rotate(-3)">
<rect x="39.0" y="-193" width="10" height="193" rx="3" fill="#4a9ad2"/>
<rect x="-40.0" y="-198" width="80" height="198" rx="5" fill="#79c0ee"/>
<path d="M-38.5 -22 Q-20.0 -36 0 -22 T38.5 -22 V-2 Q38.0 0 34.0 0 H-34.0 Q-38.0 0 -38.5 -2Z" fill="#7a4a33" strokeWidth="2.5"/>
<path d="M-24.0 -198 H24.0 V-132.66 Q0 -123.66 -24.0 -132.66Z" fill="#1f3a78" strokeWidth="3"/>
<text x="0" y="-170.5572" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff" stroke="none">SR12</text>
<path d="M-18.0 -133.66 Q0 -143.66 18.0 -133.66Z" fill="#6fbf5a" stroke="none"/><circle cx="0" cy="-141.66" r="2.6" fill="#ffd36b" stroke="none"/>
<use href={`#${u}kface`} transform="translate(0 -108.66) scale(0.78)"/>
<text x="0" y="-80.66" textAnchor="middle" fontSize="15" fontWeight="700" fill="#1f3a78" stroke="none">Go Milku</text>
</g>
<g transform="translate(346 312) rotate(3)">
<rect x="39.0" y="-193" width="10" height="193" rx="3" fill="#dc9024"/>
<rect x="-40.0" y="-198" width="80" height="198" rx="5" fill="#f7b43f"/>
<path d="M-38.5 -22 Q-20.0 -36 0 -22 T38.5 -22 V-2 Q38.0 0 34.0 0 H-34.0 Q-38.0 0 -38.5 -2Z" fill="#fff3c9" strokeWidth="2.5"/>
<path d="M-24.0 -198 H24.0 V-132.66 Q0 -123.66 -24.0 -132.66Z" fill="#1f3a78" strokeWidth="3"/>
<text x="0" y="-170.5572" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff" stroke="none">SR12</text>
<path d="M-18.0 -133.66 Q0 -143.66 18.0 -133.66Z" fill="#6fbf5a" stroke="none"/><circle cx="0" cy="-141.66" r="2.6" fill="#ffd36b" stroke="none"/>
<use href={`#${u}kface`} transform="translate(0 -108.66) scale(0.78)"/>
<text x="0" y="-80.66" textAnchor="middle" fontSize="15" fontWeight="700" fill="#1f3a78" stroke="none">Go Milku</text>
<text x="0" y="-66.66" textAnchor="middle" fontSize="10" fontWeight="700" fill="#b9791a" stroke="none">GOLD</text>
</g>
<g transform="translate(300 334) rotate(-3)">
<rect x="32.0" y="-87" width="10" height="87" rx="3" fill="#d4668a"/>
<rect x="-33.0" y="-92" width="66" height="92" rx="5" fill="#f58aa8"/>
<ellipse cx="0" cy="-38.64" rx="23.759999999999998" ry="23.92" fill="#8fd0f3" stroke="none"/>
<path d="M-31.5 -22 Q-16.5 -36 0 -22 T31.5 -22 V-2 Q31.0 0 27.0 0 H-27.0 Q-31.0 0 -31.5 -2Z" fill="#fbc3d3" strokeWidth="2.5"/>
<path d="M-19.8 -92 H19.8 V-58.88 Q0 -49.88 -19.8 -58.88Z" fill="#1f3a78" strokeWidth="3"/>
<text x="0" y="-78.0896" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff" stroke="none">SR12</text>
<path d="M-14.850000000000001 -59.88 Q0 -69.88 14.850000000000001 -59.88Z" fill="#6fbf5a" stroke="none"/><circle cx="0" cy="-67.88" r="2.6" fill="#ffd36b" stroke="none"/>
<use href={`#${u}kface`} transform="translate(0 -44.88) scale(0.55)"/>
<text x="0" y="-25.880000000000003" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1f3a78" stroke="none">Go Milku</text>
</g>
<g transform="translate(370 336) rotate(3)">
<rect x="32.0" y="-85" width="10" height="85" rx="3" fill="#5aa6d8"/>
<rect x="-33.0" y="-90" width="66" height="90" rx="5" fill="#8dcdf2"/>
<path d="M-31.5 -22 Q-16.5 -36 0 -22 T31.5 -22 V-2 Q31.0 0 27.0 0 H-27.0 Q-31.0 0 -31.5 -2Z" fill="#ffffff" strokeWidth="2.5"/>
<path d="M-19.8 -90 H19.8 V-57.6 Q0 -48.6 -19.8 -57.6Z" fill="#1f3a78" strokeWidth="3"/>
<text x="0" y="-76.392" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff" stroke="none">SR12</text>
<path d="M-14.850000000000001 -58.6 Q0 -68.6 14.850000000000001 -58.6Z" fill="#6fbf5a" stroke="none"/><circle cx="0" cy="-66.6" r="2.6" fill="#ffd36b" stroke="none"/>
<use href={`#${u}kface`} transform="translate(0 -43.6) scale(0.55)"/>
<text x="0" y="-24.6" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1f3a78" stroke="none">Go Milku</text>
</g>
<g transform="translate(436 312) rotate(6) scale(.9)">
<rect x="-30" y="-124" width="60" height="124" rx="11" fill="#e5594f"/>
<rect x="-18" y="-146" width="36" height="26" rx="5" fill="#cf463d"/>
<rect x="-14" y="-162" width="28" height="18" rx="4" fill="#3a3535"/>
<path d="M-11 -160 Q-16 -200 0 -210 Q16 -200 11 -160Z" fill="#2f2a2a"/>
<use href={`#${u}kface`} transform="translate(0 -104) scale(.62)"/>
<rect x="-26" y="-86" width="52" height="58" rx="6" fill="#fde6e0"/>
<text x="0" y="-62" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#b33a33" stroke="none">Serum</text>
<text x="0" y="-45" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#b33a33" stroke="none">Retinol</text>
</g>
<g transform="translate(496 312) rotate(13)">
<path d="M-31 0 L-28 -172 Q0 -186 28 -172 L31 0 Z" fill="#fffaf0"/>
<rect x="-17" y="-206" width="34" height="36" rx="7" fill="#fff"/>
<path d="M-8 -203V-173M0 -203V-173M8 -203V-173" fill="none" strokeWidth="2"/>
<path d="M-27 -72 H27" fill="none" stroke="#6dc5b0" strokeWidth="8"/>
<use href={`#${u}kface`} transform="translate(0 -148) scale(.72)"/>
<text x="0" y="-92" textAnchor="middle" fontSize="11" fontWeight="700" fill="#2c4a3b" stroke="none">Pasta Gigi</text>
<text x="0" y="-72" textAnchor="middle" fontSize="17" fontWeight="700" fill="#2c4a3b" stroke="none">SR12</text>
</g>
<g transform="translate(116 338) scale(.84)">
<rect x="-52" y="-108" width="104" height="108" rx="20" fill="#8c4d25"/>
<rect x="-44" y="-134" width="88" height="28" rx="9" fill="#f2b84b"/>
<path d="M-26 -130V-110M-9 -130V-110M8 -130V-110M25 -130V-110" fill="none" strokeWidth="2"/>
<rect x="-44" y="-96" width="88" height="86" rx="12" fill="#f7d067"/>
<use href={`#${u}kface`} transform="translate(0 -73) scale(.88)"/>
<text x="0" y="-40" textAnchor="middle" fontSize="16" fontWeight="700" fill="#7a3d18" stroke="none">Sari</text>
<text x="0" y="-21" textAnchor="middle" fontSize="16" fontWeight="700" fill="#7a3d18" stroke="none">Kurma</text>
</g>
<ellipse cx="206" cy="476" rx="15" ry="10" fill="#6b3a1f" transform="rotate(-20 206 476)"/>
<ellipse cx="226" cy="488" rx="13" ry="9" fill="#7c4526" transform="rotate(15 226 488)"/>
<g transform="translate(494 336) scale(.84)">
<rect x="-36" y="-118" width="72" height="118" rx="16" fill="#cfe9b5"/>
<rect x="-20" y="-140" width="40" height="26" rx="6" fill="#b4d896"/>
<rect x="-7" y="-160" width="14" height="24" fill="#3f7a5a"/>
<rect x="-12" y="-176" width="46" height="18" rx="7" fill="#3f7a5a"/>
<use href={`#${u}kface`} transform="translate(0 -92) scale(.78)"/>
<text x="0" y="-52" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#2f5f46" stroke="none">Salimah</text>
<text x="0" y="-34" textAnchor="middle" fontSize="14" fontWeight="700" fill="#2f5f46" stroke="none">Slim</text>
</g>
<g transform="translate(414 338) rotate(-8) scale(.9)">
<path d="M-42 0 L-38 -104 Q0 -116 38 -104 L42 0 Z" fill="#f4a6c6"/>
<path d="M-38 -96 Q0 -108 38 -96" fill="none" strokeWidth="2.5"/>
<path d="M-38 -104 L-34 -112 L-26 -104 L-18 -112 L-10 -104 L-2 -112 L6 -104 L14 -112 L22 -104 L30 -112 L38 -104" fill="#f4a6c6" strokeWidth="2.5"/>
<use href={`#${u}kface`} transform="translate(0 -76) scale(.8)"/>
<text x="0" y="-40" textAnchor="middle" fontSize="17" fontWeight="700" fill="#8a1f4a" stroke="none">Glow</text>
<text x="0" y="-21" textAnchor="middle" fontSize="17" fontWeight="700" fill="#8a1f4a" stroke="none">Mill</text>
</g>
<rect x="90" y="298" width="460" height="122" rx="14" fill="#e6b077"/>
<rect x="90" y="298" width="460" height="18" rx="7" fill="#f2d19a"/>
</g>
<g filter={`url(#${u}stk)`} fill="#fff3b8"><use href={`#${u}spark`} transform="translate(40 120) scale(1.2)"/><use href={`#${u}spark`} fill="#ffd36b" transform="translate(604 150) scale(1.1)"/><use href={`#${u}spark`} transform="translate(320 26)"/></g>
    </svg>
  );
}
