/**
 * Produk SR12 digambar ulang bergaya ilustrasi chibi (garis tepi tebal, warna datar, kilau) supaya selaras dengan maskot,
 * tetap mengikuti desain kemasan aslinya: Pasta Gigi Charcoal, Salimah Slim, Serum Retinol, Maxi Propolis,
 * Go Milku (Cokelat, Strawberry, Vanila, Gold) dan Sabun DNA Salmon. Merek: SR12 (bukan SK12). Dipakai di dalam <svg> SrCrate.
 */
import type { CSSProperties, ReactNode } from "react";

const OL = "#2c4a3b";
/** Pembungkus animasi intro: produk "jatuh" ke dalam peti satu per satu (diatur lewat CSS .lg-scene.intro .pd, urutan = --pd). */
const Drop = ({ i, children }: { i: number; children: ReactNode }) => <g className="pd" style={{ "--pd": i } as CSSProperties}>{children}</g>;
const SERIF = "Georgia, 'Times New Roman', serif";
const Shine = ({ x, y, w, h, o = 0.5 }: { x: number; y: number; w: number; h: number; o?: number }) => <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) / 2} fill="#fff" opacity={o} stroke="none" />;
const Leaf = ({ x, y, s = 1, c = "#4caf50" }: { x: number; y: number; s?: number; c?: string }) => <path d="M0 0 C6 -3 9 -9 8 -14 C2 -12 -3 -8 -4 -2 Z" transform={`translate(${x} ${y}) scale(${s})`} fill={c} strokeWidth="1.4" />;

type Flavor = "cokelat" | "strawberry" | "vanila" | "gold";
const GM: Record<Flavor, { body: string; shade: string; band: string; label: string }> = {
  cokelat: { body: "#8fcdf4", shade: "#5fa9de", band: "#6b3f26", label: "RASA COKELAT" },
  strawberry: { body: "#f9a0bc", shade: "#e0709a", band: "#d6457a", label: "RASA STRAWBERRY" },
  vanila: { body: "#cdeafa", shade: "#98c8e6", band: "#4a90d9", label: "RASA VANILA" },
  gold: { body: "#ffdc52", shade: "#e5b21c", band: "#d68f0e", label: "GOLD 800 g" },
};

function GoMilkuBox({ x, y, f, w = 58, h = 120 }: { x: number; y: number; f: Flavor; w?: number; h?: number }) {
  const c = GM[f]; const cx = w / 2;
  return (
    <g transform={`translate(${x} ${y})`} strokeWidth="2.6">
      <rect width={w} height={h} rx="6" fill={c.body} />
      <path d={`M${w - 10} 1 H${w - 6} Q${w - 1} 1 ${w - 1} 6 V${h - 6} Q${w - 1} ${h - 1} ${w - 6} ${h - 1} H${w - 10}Z`} fill={c.shade} stroke="none" />
      {/* seni rasa */}
      {f === "cokelat" && <g strokeWidth="1.8"><path d={`M2 ${h - 6} V${h - 30} Q12 ${h - 46} 22 ${h - 32} Q30 ${h - 52} 38 ${h - 34} Q48 ${h - 42} ${w - 2} ${h - 26} V${h - 6}Z`} fill="#7a4527" stroke="none" /><rect x="34" y={h - 62} width="9" height="9" rx="2" fill="#7a4527" /><rect x="43" y={h - 58} width="8" height="8" rx="2" fill="#935a35" /></g>}
      {f === "strawberry" && <g strokeWidth="1.8"><path d={`M2 ${h - 6} V${h - 28} Q16 ${h - 40} 28 ${h - 28} Q42 ${h - 38} ${w - 2} ${h - 26} V${h - 6}Z`} fill="#fff" stroke="none" opacity=".92" /><path d={`M38 ${h - 42} C28 ${h - 48} 28 ${h - 62} 36 ${h - 62} Q40 ${h - 60} 44 ${h - 62} C52 ${h - 60} 50 ${h - 48} 38 ${h - 42}Z`} fill="#e53b52" /><Leaf x={40} y={h - 62} s={1} /></g>}
      {f === "vanila" && <g strokeWidth="1.8"><path d={`M2 ${h - 6} V${h - 30} Q14 ${h - 46} 26 ${h - 30} Q40 ${h - 44} ${w - 2} ${h - 28} V${h - 6}Z`} fill="#fff" stroke="none" /><circle cx="40" cy={h - 52} r="3.6" fill="#fff4c4" /><path d={`M40 ${h - 62} q5 4 0 9 q-5 -5 0 -9 M30 ${h - 52} q4 -5 9 0 q-5 5 -9 0 M50 ${h - 52} q-4 -5 -9 0 q5 5 9 0`} fill="#fff" strokeWidth="1.3" /></g>}
      {f === "gold" && <g strokeWidth="1.8"><path d={`M2 ${h - 6} V${h - 34} Q16 ${h - 50} 30 ${h - 36} Q44 ${h - 48} ${w - 2} ${h - 34} V${h - 6}Z`} fill="#6bbf4a" stroke="none" /><path d={`M6 ${h - 8} Q12 ${h - 22} 20 ${h - 10} Q30 ${h - 26} 36 ${h - 8}Z`} fill="#fff" stroke="none" opacity=".92" /><ellipse cx="44" cy={h - 22} rx="7" ry="4.6" fill="#fff" /><circle cx="44" cy={h - 25} r="1.6" fill="#2c4a3b" stroke="none" /></g>}
      {/* tab biru tua SR12 Herbal */}
      <path d={`M${cx - 14} 0 H${cx + 14} V26 Q${cx} 36 ${cx - 14} 26Z`} fill="#1f3a78" strokeWidth="2.2" />
      <text x={cx} y="12" textAnchor="middle" fontSize="8" fontFamily={SERIF} fontWeight="700" fill="#fff" stroke="none">SR12</text>
      <text x={cx} y="20" textAnchor="middle" fontSize="5" fontFamily={SERIF} fill="#cfe0ff" stroke="none">Herbal</text>
      <Leaf x={cx} y={31} s={0.7} />
      <text x={cx} y="53" textAnchor="middle" fontSize={w * 0.18} fontStyle="italic" fontWeight="800" fill="#2a6fd1" stroke="#fff" strokeWidth="3" paintOrder="stroke" strokeLinejoin="round">GoMilku</text>
      {/* lencana vitamin dan mineral */}
      <circle cx={w - 14} cy={h - 31} r="8" fill="#ffcc3d" stroke="#e0482f" strokeWidth="2.4" />
      <path d={`M${w - 14} ${h - 35.5} v9 M${w - 18.5} ${h - 31} h9`} stroke="#c53a22" strokeWidth="3" fill="none" />
      <rect x="3" y={h - 24} width={w - 6} height="10" rx="3" fill={c.band} strokeWidth="1.6" /><text x={cx} y={h - 16.4} textAnchor="middle" fontSize={Math.min(5.4, (w - 12) / (c.label.length * 0.64))} fontWeight="800" fill="#fff" stroke="none">{c.label}</text>
      <Shine x={5} y={6} w={4} h={h - 24} o={0.35} />
    </g>
  );
}

export default function SrProducts() {
  return (
    <g stroke={OL} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
      {/* ===== baris belakang ===== */}
      {/* Pasta Gigi Charcoal: kotak + tube (nama di bagian atas yang terlihat) */}
      <Drop i={0}>
      <g transform="translate(112 98)">
        <rect width="58" height="224" rx="5" fill="#1b1b22" />
        <path d="M0 146 Q14 132 30 146 Q44 158 58 140 V219 Q58 224 53 224 H5 Q0 224 0 219Z" fill="#fff" />
        <path d="M32 154 Q44 150 47 160 Q43 180 36 196 Q29 204 25 192 Q23 172 32 154Z" fill="#26262e" strokeWidth="1.8" /><Leaf x={22} y={204} s={1.1} /><Leaf x={34} y={208} s={1} c="#6bbf4a" />
        <circle cx="14" cy="164" r="7" fill="#d9d9de" strokeWidth="1.6" /><text x="14" y="166.4" textAnchor="middle" fontSize="5.6" fontFamily={SERIF} fontWeight="700" fill="#555" stroke="none">SR12</text>
        <text transform="translate(34 134) rotate(-90)" fontSize="18" fontWeight="800" fill="#fff" stroke="none" letterSpacing=".6">PASTA GIGI</text>
        <text transform="translate(49 132) rotate(-90)" fontSize="9" fontWeight="800" fill="#fff" stroke="none" letterSpacing="1.4">CHARCOAL</text>
        <text transform="translate(11 132) rotate(-90)" fontSize="9" fontFamily={SERIF} fontWeight="700" fill="#fff" stroke="none">SR12</text>
        <Shine x={6} y={8} w={4} h={120} o={0.14} />
      </g>
      </Drop>
      <Drop i={1}>
      <g transform="translate(164 124)">
        <rect x="6" y="0" width="46" height="14" rx="3" fill="#eceaf0" /><path d="M13 3V11M20 3V11M27 3V11M34 3V11M41 3V11" strokeWidth="1.3" opacity=".5" fill="none" />
        <path d="M6 14 H52 Q56 14 57 18 L60 192 Q60 198 54 198 H4 Q-2 198 -2 192 L1 18 Q2 14 6 14Z" fill="#fff" />
        <path d="M1.4 18 Q2 14 6 14 H52 Q56 14 57 18 L58.6 112 Q30 126 -0.4 108Z" fill="#1b1b22" stroke="none" />
        <path d="M6 14 H52 Q56 14 57 18 L60 192 Q60 198 54 198 H4 Q-2 198 -2 192 L1 18 Q2 14 6 14Z" fill="none" />
        <path d="M30 128 Q42 124 45 134 Q41 152 34 168 Q27 176 23 164 Q21 144 30 128Z" fill="#26262e" strokeWidth="1.8" /><Leaf x={20} y={176} s={1.1} /><Leaf x={32} y={180} s={1} c="#6bbf4a" />
        <text transform="translate(33 108) rotate(-90)" fontSize="14" fontWeight="800" fill="#fff" stroke="none" letterSpacing=".4">PASTA GIGI</text>
        <text transform="translate(48 108) rotate(-90)" fontSize="7.4" fontWeight="800" fill="#fff" stroke="none" letterSpacing="1">CHARCOAL</text>
        <Shine x={6} y={124} w={4} h={60} o={0.55} />
      </g>
      </Drop>

      {/* Salimah Slim: kotak + botol + kapsul */}
      <Drop i={2}>
      <g transform="translate(222 142)">
        <rect width="70" height="180" rx="5" fill="#ecd94a" />
        <path d="M58 1 H65 Q69 1 69 6 V174 Q69 179 65 179 H58Z" fill="#c9bf2c" stroke="none" />
        <circle cx="14" cy="14" r="8" fill="#fff" strokeWidth="1.8" /><Leaf x={14} y={19} s={0.9} />
        <path d="M54 8 q6 -2 8 4 q-5 5 -8 -4Z" fill="#e0482f" strokeWidth="1.4" />
        <text x="34" y="50" textAnchor="middle" fontSize="12.4" fontFamily={SERIF} fontStyle="italic" fontWeight="800" fill="#3a2a14" stroke="none">SALIMAH</text>
        <text x="34" y="72" textAnchor="middle" fontSize="21" fontFamily={SERIF} fontStyle="italic" fontWeight="800" fill="#3a2a14" stroke="none">SLIM</text>
                <path d="M26 92 Q42 106 30 122 Q18 138 32 154 L46 154 Q58 138 46 122 Q34 106 48 92Z" fill="#a9cf3a" strokeWidth="1.8" opacity=".9" />
        <text x="35" y="168" textAnchor="middle" fontSize="15" fontWeight="800" fill="#3a2a14" stroke="none">60</text>
        <text x="35" y="176" textAnchor="middle" fontSize="5" fontWeight="800" fill="#3a2a14" stroke="none">Kapsul</text>
        <Shine x={6} y={22} w={4} h={140} o={0.35} />
      </g>
      </Drop>
      <Drop i={3}>
      <g transform="translate(292 196)">
        <rect x="2" y="0" width="56" height="30" rx="6" fill="#f6f6f8" /><path d="M10 4V26M18 4V26M26 4V26M34 4V26M42 4V26M50 4V26" strokeWidth="1.3" opacity=".25" fill="none" />
        <rect x="6" y="28" width="48" height="10" rx="3" fill="#e8e8ee" />
        <path d="M6 44 Q6 36 14 36 H46 Q54 36 54 44 V114 Q54 126 42 126 H18 Q6 126 6 114Z" fill="#d8e44a" />
        <path d="M40 38 H46 Q54 38 54 46 V114 Q54 126 42 126 H38Z" fill="#a9c82a" stroke="none" />
        <text x="30" y="68" textAnchor="middle" fontSize="9.4" fontFamily={SERIF} fontStyle="italic" fontWeight="800" fill="#3a2a14" stroke="none">SALIMAH</text>
        <text x="30" y="84" textAnchor="middle" fontSize="14" fontFamily={SERIF} fontStyle="italic" fontWeight="800" fill="#3a2a14" stroke="none">SLIM</text>
        <text x="30" y="108" textAnchor="middle" fontSize="12" fontWeight="800" fill="#3a2a14" stroke="none">60</text>
        <Shine x={11} y={42} w={4} h={70} o={0.5} />
      </g>
      </Drop>

      {/* Serum Retinol: kotak + botol pipet */}
      <Drop i={4}>
      <g transform="translate(322 118)">
        <rect width="64" height="204" rx="5" fill="#c9212b" />
        <path d="M52 1 H59 Q63 1 63 6 V198 Q63 203 59 203 H52Z" fill="#a1141e" stroke="none" />
        <path d="M42 0 H56 V50 L42 60Z" fill="#fff" strokeWidth="2" />
        <text x="7" y="34" fontSize="15" fontFamily={SERIF} fontWeight="700" fill="#fff" stroke="none">SR12</text>
        <text x="7" y="43" fontSize="5" fontWeight="700" fill="#fff" stroke="none">SKIN CARE</text>
        <text x="7" y="74" fontSize="11" fontWeight="800" fill="#fff" stroke="none">SERUM</text>
        <text x="7" y="87" fontSize="11" fontWeight="800" fill="#fff" stroke="none">RETINOL</text>
        <path d="M7 100 H46 M7 108 H38 M7 116 H44" stroke="#ffd0d0" strokeWidth="2" opacity=".7" />
        <Shine x={6} y={104} w={4} h={90} o={0.25} />
      </g>
      </Drop>
      <Drop i={5}>
      <g transform="translate(364 180)">
        <rect x="12" y="0" width="24" height="40" rx="11" fill="#222228" /><Shine x={17} y={6} w={3.4} h={22} o={0.35} />
        <rect x="6" y="36" width="36" height="22" rx="4" fill="#26262c" /><path d="M8 44H40M8 50H40" strokeWidth="1.3" stroke="#6a6a72" fill="none" />
        <path d="M2 74 Q2 58 14 58 H34 Q46 58 46 74 V128 Q46 142 32 142 H16 Q2 142 2 128Z" fill="#b11f27" />
        <path d="M34 60 H34 Q46 60 46 74 V128 Q46 142 32 142 H30Z" fill="#8a141c" stroke="none" />
        <rect x="9" y="84" width="30" height="40" rx="5" fill="#f3e3e0" strokeWidth="1.8" />
        <text x="24" y="98" textAnchor="middle" fontSize="9" fontFamily={SERIF} fontWeight="700" fill="#b11f27" stroke="none">SR12</text>
        <text x="24" y="110" textAnchor="middle" fontSize="6" fontWeight="800" fill="#b11f27" stroke="none">RETINOL</text>
        <text x="24" y="118" textAnchor="middle" fontSize="6" fontWeight="800" fill="#b11f27" stroke="none">SERUM</text>
        <Shine x={6} y={64} w={3.6} h={16} o={0.5} />
      </g>
      </Drop>

      {/* Maxi Propolis: kotak hitam emas + botol pipet amber */}
      <Drop i={6}>
      <g transform="translate(414 100)">
        <rect width="68" height="222" rx="5" fill="#15151a" />
        <path d="M56 1 H63 Q67 1 67 6 V216 Q67 221 63 221 H56Z" fill="#0a0a0d" stroke="none" />
        <path d="M10 0 H58 V34 Q34 48 10 34Z" fill="#fff" strokeWidth="2" />
        <circle cx="16" cy="12" r="5.4" fill="#fff" strokeWidth="1.4" /><Leaf x={16} y={16} s={0.6} />
        <text x="36" y="20" textAnchor="middle" fontSize="13" fontFamily={SERIF} fontWeight="700" fill="#2b2b30" stroke="none">SR12</text>
        <text x="36" y="30" textAnchor="middle" fontSize="7.6" fontFamily={SERIF} fill="#3a8a4a" stroke="none">Herbal</text>
        <text x="34" y="82" textAnchor="middle" fontSize="26" fontFamily={SERIF} fontStyle="italic" fontWeight="700" fill="#e8b53c" stroke="none">Maxi</text>
        <text x="34" y="106" textAnchor="middle" fontSize="17.5" fontFamily={SERIF} fontStyle="italic" fontWeight="700" fill="#e8b53c" stroke="none">Propolis</text>
        <path d="M14 116 Q36 124 56 112" stroke="#e8b53c" strokeWidth="1.4" fill="none" opacity=".8" />
        <path d="M10 134 H56 M10 144 H46 M10 154 H52" stroke="#f0c860" strokeWidth="2" opacity=".75" />
        <Shine x={6} y={44} w={4} h={150} o={0.12} />
      </g>
      </Drop>
      <Drop i={7}>
      <g transform="translate(470 166)">
        <rect x="14" y="0" width="28" height="48" rx="13" fill="#17171c" /><Shine x={19} y={7} w={3.6} h={26} o={0.35} />
        <rect x="8" y="44" width="40" height="30" rx="4" fill="#1c1c22" /><path d="M10 52H46M10 60H46M10 68H46" strokeWidth="1.3" stroke="#5a5a62" fill="none" />
        <path d="M2 90 Q2 74 16 74 H40 Q54 74 54 90 V140 Q54 156 38 156 H18 Q2 156 2 140Z" fill="#c47a22" />
        <path d="M40 76 Q54 76 54 90 V140 Q54 156 38 156 H34Z" fill="#8f4f12" stroke="none" />
        <rect x="8" y="98" width="40" height="46" rx="5" fill="#17171c" strokeWidth="1.8" />
        <Leaf x={15} y={110} s={0.8} />
        <text x="30" y="122" textAnchor="middle" fontSize="11" fontFamily={SERIF} fontStyle="italic" fontWeight="700" fill="#e8b53c" stroke="none">Maxi</text>
        <text x="30" y="135" textAnchor="middle" fontSize="9" fontFamily={SERIF} fontStyle="italic" fontWeight="700" fill="#e8b53c" stroke="none">Propolis</text>
        <Shine x={7} y={80} w={3.6} h={14} o={0.5} />
      </g>
      </Drop>

      {/* ===== baris depan (lebih pendek agar nama produk di belakang tetap terlihat) ===== */}
      <Drop i={8}><GoMilkuBox x={216} y={226} f="cokelat" w={50} h={96} /></Drop>
      <Drop i={9}><GoMilkuBox x={263} y={226} f="strawberry" w={50} h={96} /></Drop>
      <Drop i={10}><GoMilkuBox x={310} y={226} f="vanila" w={50} h={96} /></Drop>
      <Drop i={11}><GoMilkuBox x={357} y={214} f="gold" w={56} h={108} /></Drop>
      {/* kapsul Salimah */}
      <Drop i={12}><g strokeWidth="1.8"><ellipse cx="190" cy="309" rx="11" ry="5" transform="rotate(-12 190 309)" fill="#c5dc3a" /><ellipse cx="206" cy="313" rx="11" ry="5" transform="rotate(8 206 313)" fill="#b4cf2c" /><ellipse cx="197" cy="317" rx="11" ry="5" transform="rotate(-4 197 317)" fill="#d3e64a" /></g></Drop>
      {/* Sabun DNA Salmon: kantong + sabun */}
      <Drop i={13}>
      <g transform="translate(440 226) scale(.8)">
        <path d="M6 12 Q55 4 104 12 L108 110 Q108 120 98 120 H12 Q2 120 2 110Z" fill="#46a6f0" />
        <path d="M88 8 L104 12 L108 110 Q108 120 98 120 H92Z" fill="#2f86d6" stroke="none" />
        <rect x="6" y="0" width="98" height="14" rx="4" fill="#7cc3f7" /><path d="M14 3V11M22 3V11M30 3V11M38 3V11M46 3V11M54 3V11M62 3V11M70 3V11M78 3V11M86 3V11M94 3V11" strokeWidth="1.2" opacity=".35" fill="none" />
        <text x="55" y="40" textAnchor="middle" fontSize="17" fontFamily={SERIF} fontWeight="700" fill="#fff" stroke="none" opacity=".95">SR12</text>
        <text x="55" y="48" textAnchor="middle" fontSize="5.4" fontWeight="700" fill="#fff" stroke="none" opacity=".9">SKIN CARE</text>
        <text x="55" y="66" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#fff" stroke="none">Sabun</text>
        <text x="55" y="80" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff" stroke="none">DNA Salmon</text>
        <path d="M2 94 Q20 82 38 94 T74 92 T108 90 V110 Q108 120 98 120 H12 Q2 120 2 110Z" fill="#c4e8ff" strokeWidth="1.8" />
        <circle cx="18" cy="90" r="2.4" fill="#fff" strokeWidth="1.2" /><circle cx="86" cy="86" r="2" fill="#fff" strokeWidth="1.2" />
        <text x="55" y="108" textAnchor="middle" fontSize="5.8" fontWeight="800" fill="#1d5fa8" stroke="none">NETTO : 60 GR</text>
        <Shine x={8} y={22} w={4} h={60} o={0.35} />
      </g>
      </Drop>
      <Drop i={14}>
      <g transform="translate(406 288) scale(.8)">
        <rect width="58" height="48" rx="11" fill="#2f86e3" />
        <path d="M44 2 H47 Q56 2 56 11 V37 Q56 46 47 46 H40Z" fill="#1f63b8" stroke="none" />
        <text x="29" y="28" textAnchor="middle" fontSize="15" fontFamily={SERIF} fontWeight="700" fill="#1a55a8" stroke="none">SR12</text>
        <text x="29" y="37" textAnchor="middle" fontSize="4.8" fontWeight="700" fill="#1a55a8" stroke="none">SKIN CARE</text>
        <Shine x={6} y={6} w={22} h={5} o={0.5} />
      </g>
      </Drop>
    </g>
  );
}
