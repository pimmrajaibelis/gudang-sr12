"use client";
import { useId } from "react";
import SrProducts from "./SrProducts";


/**
 * Peti gudang terbuka berisi produk SR12 bergaya ilustrasi (lihat SrProducts.tsx).
 * Gambar dekoratif: para maskot berdiri di depannya.
 */
export default function SrCrate({ className = "" }: { className?: string }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className={`lg-crate ${className}`} viewBox="-34 46 708 376" aria-hidden="true" focusable="false" fontFamily="Fredoka, 'Baloo 2', Nunito, system-ui, sans-serif">
<defs>
<filter id={`${u}stk`} filterUnits="userSpaceOnUse" x="-30" y="-30" width="700" height="480">
<feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="d"/>
<feFlood floodColor="#fffaf0"/>
<feComposite in2="d" operator="in" result="w"/>
<feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<linearGradient id={`${u}front`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#efc387"/><stop offset=".55" stopColor="#e0ab6c"/><stop offset="1" stopColor="#c98f52"/></linearGradient>
<linearGradient id={`${u}inner`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9a6a38"/><stop offset="1" stopColor="#7d5228"/></linearGradient>
<linearGradient id={`${u}flapL`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#e8bb80"/><stop offset="1" stopColor="#d29b5d"/></linearGradient>
<linearGradient id={`${u}flapR`} x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#e8bb80"/><stop offset="1" stopColor="#d29b5d"/></linearGradient>
<linearGradient id={`${u}well`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a210a" stopOpacity="0"/><stop offset="1" stopColor="#3a210a" stopOpacity=".42"/></linearGradient>
<pattern id={`${u}corr`} width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 4 H8" stroke="#8a5a2c" strokeWidth="1.1" opacity=".16"/></pattern>
<path id={`${u}spark`} d="M0 -11 Q2 -3 11 0 Q2 3 0 11 Q-2 3 -11 0 Q-2 -3 0 -11Z"/>
</defs>
<ellipse cx="320" cy="424" rx="292" ry="11" fill="#173326" opacity=".28"/>
<g filter={`url(#${u}stk)`} stroke="#2c4a3b" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
{/* tutup samping yang terbuka ke luar: sisi luar terang, sisi dalam gelap, ada lipatan */}
<path d="M96 322 L40 238 L104 210 L138 318Z" fill={`url(#${u}flapL)`}/>
<path d="M104 312 L60 244 L104 226 L130 310Z" fill="#b8854f" stroke="none" opacity=".5"/>
<path d="M96 322 L138 318" stroke="#8a5a2c" strokeWidth="2.4" fill="none"/>
<path d="M544 322 L600 238 L536 210 L502 318Z" fill={`url(#${u}flapR)`}/>
<path d="M536 312 L580 244 L536 226 L510 310Z" fill="#b8854f" stroke="none" opacity=".5"/>
<path d="M544 322 L502 318" stroke="#8a5a2c" strokeWidth="2.4" fill="none"/>
{/* bagian dalam peti */}
<rect x="100" y="244" width="440" height="86" rx="8" fill={`url(#${u}inner)`}/>
{/* Produk SR12 bergaya ilustrasi chibi; bagian bawahnya terselip di balik sisi depan peti */}
<SrProducts />
{/* bayangan di mulut peti supaya produk terlihat masuk ke dalam */}
<rect x="104" y="272" width="432" height="46" fill={`url(#${u}well)`} stroke="none"/>
{/* sisi depan: kardus bergelombang */}
<rect x="90" y="316" width="460" height="104" rx="14" fill={`url(#${u}front)`}/>
<rect x="90" y="316" width="460" height="104" rx="14" fill={`url(#${u}corr)`} stroke="none"/>
<rect x="90" y="316" width="460" height="18" rx="7" fill="#f6dcab"/>
<path d="M98 334 H542" stroke="#b9803f" strokeWidth="2" opacity=".55" fill="none"/>
{/* lakban di tengah */}
<g className="tape-in"><g transform="rotate(-1.5 320 340)"><rect x="284" y="314" width="72" height="106" rx="3" fill="#f1dfae" strokeWidth="2.6"/><path d="M292 314 V420 M348 314 V420" stroke="#d8c48a" strokeWidth="1.5" opacity=".8" fill="none"/><text x="320" y="352" textAnchor="middle" fontSize="15" fontWeight="700" fill="#b38b3a" stroke="none" opacity=".85">SR12</text><text x="320" y="370" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#b38b3a" stroke="none" opacity=".75" letterSpacing="1.5">KHALIFA</text></g></g>
{/* lubang pegangan */}
<rect x="126" y="362" width="66" height="18" rx="9" fill="#7a4f25" strokeWidth="2.6"/><rect x="448" y="362" width="66" height="18" rx="9" fill="#7a4f25" strokeWidth="2.6"/>
</g>
<g filter={`url(#${u}stk)`} fill="#fff3b8"><use href={`#${u}spark`} transform="translate(40 120) scale(1.2)"/><use href={`#${u}spark`} fill="#ffd36b" transform="translate(604 150) scale(1.1)"/><use href={`#${u}spark`} transform="translate(320 70)"/></g>
    </svg>
  );
}
