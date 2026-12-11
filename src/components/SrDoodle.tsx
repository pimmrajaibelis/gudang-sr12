"use client";
import { useId } from "react";

/**
 * Doodle sambutan SR12 (karya sendiri, tanpa latar): kotak gudang ceria berisi produk SR12.
 * Outline "stiker" krem dibuat dengan filter SVG sehingga langsung menempel di panel hijau.
 */
export default function SrDoodle({ className = "" }: { className?: string }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className={`lg-doodle ${className}`} viewBox="-18 -10 676 540" role="img" aria-label="Kotak gudang ceria berisi produk SR12" fontFamily="Fredoka, 'Baloo 2', Nunito, system-ui, sans-serif" focusable="false">
<defs>
<filter id={`${u}stk`} filterUnits="userSpaceOnUse" x="-30" y="-30" width="700" height="580">
<feMorphology in="SourceAlpha" operator="dilate" radius="5.5" result="d"/>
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
<ellipse cx="320" cy="494" rx="250" ry="14" fill="#173326" opacity=".28"/>
<g filter={`url(#${u}stk)`} stroke="#2c4a3b" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
<g transform="translate(560 78)">
<g strokeWidth="4.5" fill="none"><path d="M0 -62V-52M44 -44L37 -37M62 0H52M44 44L37 37M-44 -44L-37 -37M-62 0H-52M-44 44L-37 37"/></g>
<circle r="40" fill="#ffd36b"/><use href={`#${u}kface`} transform="translate(0 4) scale(1.15)"/>
</g>
<g transform="translate(398 56)" fill="#fff">
<path d="M0 40 C-24 40 -28 10 -6 8 C-10 -16 24 -26 36 -6 C48 -24 84 -10 72 14 C96 14 96 40 72 40 Z"/>
<use href={`#${u}kface`} transform="translate(38 20) scale(.8)"/>
</g>
<use href={`#${u}leaf`} fill="#86c795" transform="translate(150 322) rotate(-38) scale(1.55)"/>
<use href={`#${u}leaf`} fill="#5e9f74" transform="translate(116 352) rotate(-72) scale(1.2)"/>
<use href={`#${u}leaf`} fill="#86c795" transform="translate(498 322) rotate(40) scale(1.55)"/>
<use href={`#${u}leaf`} fill="#5e9f74" transform="translate(528 358) rotate(72) scale(1.2)"/>
<use href={`#${u}leaf`} fill="#a6d9a8" transform="translate(120 250) rotate(-20) scale(1.0)"/>
<use href={`#${u}leaf`} fill="#a6d9a8" transform="translate(528 262) rotate(25) scale(1.0)"/>
<use href={`#${u}hex`} fill="#ffd36b" transform="translate(196 150)"/>
<use href={`#${u}hex`} fill="#ffc24a" transform="translate(166 178) scale(.8)"/>
<use href={`#${u}hex`} fill="#ffd36b" transform="translate(228 112) scale(.65)"/>
<path d="M200 338 L160 288 L212 270 L236 338Z" fill="#dca66b"/>
<path d="M440 338 L480 288 L428 270 L404 338Z" fill="#dca66b"/>
<rect x="208" y="290" width="224" height="60" rx="6" fill="#c08f58"/>
<g transform="translate(432 352) rotate(19)">
<path d="M-31 0 L-28 -172 Q0 -186 28 -172 L31 0 Z" fill="#fffaf0"/>
<rect x="-17" y="-206" width="34" height="36" rx="7" fill="#fff"/>
<path d="M-8 -203V-173M0 -203V-173M8 -203V-173" fill="none" strokeWidth="2"/>
<path d="M-26 -52 H26" fill="none" stroke="#6dc5b0" strokeWidth="8"/>
<use href={`#${u}kface`} transform="translate(0 -138) scale(.82)"/>
<text x="0" y="-92" textAnchor="middle" fontSize="11" fontWeight="700" fill="#2c4a3b" stroke="none">Pasta Gigi</text>
<text x="0" y="-72" textAnchor="middle" fontSize="17" fontWeight="700" fill="#2c4a3b" stroke="none">SR12</text>
</g>
<g transform="translate(246 326) rotate(-12)">
<path d="M-34 -150 L-34 -10 Q-34 0 -24 0 H24 Q34 0 34 -10 V-150Z" fill="#4b3326"/>
<rect x="-17" y="-186" width="34" height="40" rx="6" fill="#3a281d"/>
<rect x="-23" y="-212" width="46" height="28" rx="7" fill="#f0b94a"/>
<path d="M-12 -208V-188M0 -208V-188M12 -208V-188" fill="none" strokeWidth="2"/>
<rect x="-30" y="-126" width="60" height="104" rx="9" fill="#f7cf63"/>
<use href={`#${u}kface`} transform="translate(0 -102) scale(.78)"/>
<text x="0" y="-62" textAnchor="middle" fontSize="14" fontWeight="700" fill="#5a3a1c" stroke="none">Maxi</text>
<text x="0" y="-42" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#5a3a1c" stroke="none">Propolis</text>
<path d="M-34 -100 Q-62 -128 -76 -154" fill="none" strokeWidth="4"/>
<use href={`#${u}fist`} transform="translate(-77 -158) scale(.85)"/>
</g>
<g transform="translate(326 346)">
<path d="M-48 0 V-150 Q-48 -178 -32 -192 L-26 -202 H26 L32 -192 Q48 -178 48 -150 V0 Z" fill="#fff9e8"/>
<rect x="-32" y="-236" width="64" height="38" rx="8" fill="#fff"/>
<path d="M-16 -232V-202M-5 -232V-202M6 -232V-202M17 -232V-202" fill="none" strokeWidth="2"/>
<use href={`#${u}kface`} transform="translate(0 -158) scale(1.1)"/>
<text x="0" y="-108" textAnchor="middle" fontSize="19" fontWeight="700" fill="#2c4a3b" stroke="none">Susu</text>
<text x="0" y="-78" textAnchor="middle" fontSize="26" fontWeight="700" fill="#2c4a3b" stroke="none">SR12</text>
<use href={`#${u}leaf`} fill="#86c795" transform="translate(34 -92) rotate(35) scale(.32)"/>
</g>
<g transform="translate(386 350) rotate(6) scale(.94)">
<rect x="-30" y="-124" width="60" height="124" rx="11" fill="#e5594f"/>
<rect x="-18" y="-146" width="36" height="26" rx="5" fill="#cf463d"/>
<rect x="-14" y="-162" width="28" height="18" rx="4" fill="#3a3535"/>
<path d="M-11 -160 Q-16 -200 0 -210 Q16 -200 11 -160Z" fill="#2f2a2a"/>
<use href={`#${u}kface`} transform="translate(0 -104) scale(.62)"/>
<rect x="-26" y="-86" width="52" height="58" rx="6" fill="#fde6e0"/>
<text x="0" y="-62" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#b33a33" stroke="none">Serum</text>
<text x="0" y="-45" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#b33a33" stroke="none">Retinol</text>
</g>
<rect x="200" y="338" width="240" height="140" rx="10" fill="#e6b077"/>
<rect x="200" y="338" width="240" height="18" rx="6" fill="#f2d19a"/>
<use href={`#${u}kface`} transform="translate(262 414) scale(1.5)"/>
<g transform="translate(330 380)"><rect width="66" height="60" rx="6" fill="#fffaf0" strokeWidth="3"/>
<text x="33" y="19" textAnchor="middle" fontSize="13" fontWeight="700" fill="#2c4a3b" stroke="none">SR12</text>
<path d="M10 26V50M16 26V50M21 26V50M29 26V50M34 26V50M42 26V50M47 26V50M55 26V50" fill="none" strokeWidth="2.4"/></g>
<g transform="translate(140 470)">
<rect x="-52" y="-108" width="104" height="108" rx="20" fill="#8c4d25"/>
<rect x="-44" y="-134" width="88" height="28" rx="9" fill="#f2b84b"/>
<path d="M-26 -130V-110M-9 -130V-110M8 -130V-110M25 -130V-110" fill="none" strokeWidth="2"/>
<rect x="-44" y="-96" width="88" height="86" rx="12" fill="#f7d067"/>
<use href={`#${u}kface`} transform="translate(0 -73) scale(.88)"/>
<text x="0" y="-40" textAnchor="middle" fontSize="16" fontWeight="700" fill="#7a3d18" stroke="none">Sari</text>
<text x="0" y="-21" textAnchor="middle" fontSize="16" fontWeight="700" fill="#7a3d18" stroke="none">Kurma</text>
<path d="M-52 -70 Q-80 -92 -78 -122" fill="none" strokeWidth="4"/>
<use href={`#${u}fist`} transform="translate(-78 -126) scale(.85)"/>
</g>
<ellipse cx="206" cy="476" rx="15" ry="10" fill="#6b3a1f" transform="rotate(-20 206 476)"/>
<ellipse cx="226" cy="488" rx="13" ry="9" fill="#7c4526" transform="rotate(15 226 488)"/>
<g transform="translate(528 472)">
<rect x="-36" y="-118" width="72" height="118" rx="16" fill="#cfe9b5"/>
<rect x="-20" y="-140" width="40" height="26" rx="6" fill="#b4d896"/>
<rect x="-7" y="-160" width="14" height="24" fill="#3f7a5a"/>
<rect x="-12" y="-176" width="46" height="18" rx="7" fill="#3f7a5a"/>
<use href={`#${u}kface`} transform="translate(0 -92) scale(.78)"/>
<text x="0" y="-52" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#2f5f46" stroke="none">Salimah</text>
<text x="0" y="-34" textAnchor="middle" fontSize="14" fontWeight="700" fill="#2f5f46" stroke="none">Slim</text>
<path d="M36 -80 Q62 -96 66 -128" fill="none" strokeWidth="4"/>
<use href={`#${u}fist`} transform="translate(67 -132) scale(.85)"/>
</g>
<g transform="translate(446 484) rotate(-9)">
<path d="M-42 0 L-38 -104 Q0 -116 38 -104 L42 0 Z" fill="#f4a6c6"/>
<path d="M-38 -96 Q0 -108 38 -96" fill="none" strokeWidth="2.5"/>
<path d="M-38 -104 L-34 -112 L-26 -104 L-18 -112 L-10 -104 L-2 -112 L6 -104 L14 -112 L22 -104 L30 -112 L38 -104" fill="#f4a6c6" strokeWidth="2.5"/>
<use href={`#${u}kface`} transform="translate(0 -76) scale(.8)"/>
<text x="0" y="-40" textAnchor="middle" fontSize="17" fontWeight="700" fill="#8a1f4a" stroke="none">Glow</text>
<text x="0" y="-21" textAnchor="middle" fontSize="17" fontWeight="700" fill="#8a1f4a" stroke="none">Mill</text>
</g>
<g transform="translate(92 214) rotate(-10)">
<circle r="30" fill="#6fb987"/><circle r="22.5" fill="none" stroke="#fffaf0" strokeWidth="2" strokeDasharray="3 5"/>
<path d="M-12 1 L-4 10 L13 -9" fill="none" stroke="#fff" strokeWidth="7"/>
</g>
<use href={`#${u}leaf`} fill="#a6d9a8" transform="translate(172 78) rotate(28) scale(.52)"/>
<use href={`#${u}leaf`} fill="#86c795" transform="translate(262 52) rotate(-24) scale(.4)"/>
<use href={`#${u}leaf`} fill="#a6d9a8" transform="translate(604 296) rotate(-30) scale(.45)"/>
<path d="M0 8 C-18 -4 -12 -18 0 -8 C12 -18 18 -4 0 8Z" fill="#ff8fa8" transform="translate(498 408) rotate(14) scale(1.1)"/>
<use href={`#${u}spark`} fill="#fff3b8" transform="translate(70 120) scale(1.3)"/>
<use href={`#${u}spark`} fill="#ffd36b" transform="translate(600 188) scale(1.1)"/>
<use href={`#${u}spark`} fill="#fff3b8" transform="translate(330 24) scale(1)"/>
<use href={`#${u}spark`} fill="#ffd36b" transform="translate(40 300) scale(.9)"/>
<use href={`#${u}spark`} fill="#fff3b8" transform="translate(604 420) scale(1.1)"/>
</g>
    </svg>
  );
}
