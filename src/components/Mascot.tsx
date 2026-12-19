"use client";
import { createContext, CSSProperties, useContext, useEffect, useRef, useState } from "react";

/**
 * Maskot Gudang SR12: lima karakter ilustrasi (Jas, Ninja, Paket, Pemancing, Petani).
 * - Idle: dada naik-turun pelan (badan atas "bernapas") dan tubuh bergoyang sedikit.
 * - Lengan/properti dipisah jadi lapisan sendiri (public/mascots/<id>-<lengan>.webp) sehingga tangan ikut bergerak ekspresif.
 * - Klik: setiap karakter punya aksi khas + efek partikel sendiri.

 * - Maskot baru (belanja, gomilku, balerina, hijabi, tani, butcher, myers, jason, veil, valen-*, ramadan-*): satu gambar utuh (belum berlapis), jadi baru punya animasi idle saja (napas dan goyang halus), tanpa aksi klik.
 * Badan atas dan kaki memakai gambar yang sama, dipotong di pinggang (waist) agar hanya badan atas yang bernapas.
 */
export const SkinContext = createContext<string>("paket");

type Anim = "nod" | "vanish" | "hop" | "cast" | "stomp";
type Arm = { name: string; x: number; y: number; w: number; h: number; px: number; py: number };
type Skin = { id: string; label: string; blurb: string; w: number; h: number; waist: number; anim: Anim; dur: number; say: string; arms: Arm[]; still?: boolean };
export const SKINS: Skin[] = [
  { id: "jas", label: "Jas", blurb: "Rapi dan siap lapor", w: 416, h: 590, waist: 0.8, anim: "nod" as Anim, dur: 1250, say: "Siap, beres! 👍", arms: [{ name: "thumb", x: 71.972, y: 34.676, w: 28.374, h: 28.205, px: 10.37, py: 34.63 }, { name: "tablet", x: 0.173, y: 42.979, w: 43.426, h: 35.287, px: 66.53, py: 4.15 }] as Arm[] },
  { id: "ninja", label: "Ninja", blurb: "Cepat dan senyap", w: 513, h: 600, waist: 0.677, anim: "vanish" as Anim, dur: 1600, say: "Hiyaa!", arms: [{ name: "throw", x: 66.152, y: 27.938, w: 34.129, h: 27.098, px: 11.11, py: 65.04 }, { name: "chop", x: 33.848, y: 44.245, w: 23.736, h: 18.705, px: -1.78, py: 71.15 }] as Arm[] },
  { id: "paket", label: "Paket", blurb: "Antar tepat waktu", w: 461, h: 622, waist: 0.722, anim: "hop" as Anim, dur: 1150, say: "Paket sampai! 📦", arms: [{ name: "box", x: 44.219, y: 43.519, w: 55.781, h: 28.472, px: 35.57, py: 93.5 }] as Arm[] },
  { id: "pemancing", label: "Pemancing", blurb: "Sabar, pasti dapat", w: 532, h: 589, waist: 0.718, anim: "cast" as Anim, dur: 1500, say: "Strike! 🎣", arms: [{ name: "rod", x: -0.271, y: 1.711, w: 41.137, h: 75.428, px: 76.97, py: 60.45 }, { name: "bucket", x: 76.184, y: 45.844, w: 23.951, h: 46.088, px: 13.56, py: 4.51 }] as Arm[] },
  { id: "petani", label: "Petani", blurb: "Panen stok melimpah", w: 521, h: 581, waist: 0.797, anim: "stomp" as Anim, dur: 1600, say: "Panen! 🌾", arms: [{ name: "fork", x: 61.05, y: 8.426, w: 39.227, h: 91.822, px: 5.99, py: 44.53 }, { name: "crate", x: 0.276, y: 37.546, w: 41.16, h: 38.29, px: 72.82, py: 67.96 }] as Arm[] },
  // Maskot baru: gambar utuh (belum dipisah per lapisan). `still: true` = hanya animasi idle, tanpa aksi klik.
  { id: "belanja", label: "Belanja", blurb: "Belanja sayur segar", w: 464, h: 640, waist: 1, anim: "nod", dur: 0, say: "", arms: [], still: true },
  { id: "gomilku", label: "GoMilku", blurb: "Segar tiap hari", w: 400, h: 640, waist: 1, anim: "nod", dur: 0, say: "", arms: [], still: true },
  { id: "balerina", label: "Balerina", blurb: "Ringan dan gemulai", w: 401, h: 640, waist: 1, anim: "nod", dur: 0, say: "", arms: [], still: true },
  { id: "hijabi", label: "Hijabi", blurb: "Belanja penuh semangat", w: 545, h: 640, waist: 1, anim: "nod", dur: 0, say: "", arms: [], still: true },
  { id: "tani", label: "Tani", blurb: "Rajin dan ceria", w: 512, h: 640, waist: 1, anim: "nod", dur: 0, say: "", arms: [], still: true },
  { id: "butcher", label: "The Butcher", blurb: "Si tukang jagal", w: 471, h: 640, waist: 1, anim: "nod", dur: 0, say: "", arms: [], still: true },
  { id: "myers", label: "Michael Myers", blurb: "Diam dan mengintai", w: 439, h: 640, waist: 1, anim: "nod", dur: 0, say: "", arms: [], still: true },
  { id: "jason", label: "Jason", blurb: "Topeng hoki andalan", w: 446, h: 640, waist: 1, anim: "nod", dur: 0, say: "", arms: [], still: true },
  { id: "veil", label: "The Veil", blurb: "Bayangan berkerudung", w: 410, h: 640, waist: 1, anim: "nod", dur: 0, say: "", arms: [], still: true },
  // Maskot musiman (satu gambar utuh, hanya animasi idle). Valentine berupa adegan lengkap dengan hiasan.
  { id: "valen-cowo", label: "Cowo Valentine", blurb: "Mawar untuk kamu", w: 720, h: 657, waist: 1, anim: "nod", dur: 0, say: "", arms: [], still: true },
  { id: "valen-cewe", label: "Cewe Valentine", blurb: "Penuh cinta", w: 720, h: 671, waist: 1, anim: "nod", dur: 0, say: "", arms: [], still: true },
  { id: "ramadan-cowo", label: "Cowo Ramadan", blurb: "Rajin mengaji", w: 450, h: 720, waist: 1, anim: "nod", dur: 0, say: "", arms: [], still: true },
  { id: "ramadan-cewe", label: "Cewe Ramadan", blurb: "Anggun dan ceria", w: 394, h: 720, waist: 1, anim: "nod", dur: 0, say: "", arms: [], still: true },
];
export const DEFAULT_SKIN = "paket";
const MAX_H = 622;

export type Pose = "wave" | "carry" | "check" | "info" | "celebrate" | "warn" | "empty";

type Part = { id: number; kind: "emoji" | "star" | "shuriken" | "puff" | "drop"; ch?: string; dx: number; dy: number; rot: number; sz: number; dl: number; arc?: boolean; color?: string };
const r = (a: number, b: number) => a + Math.random() * (b - a);
const GOLD = ["#ffd36b", "#fff6d8", "#ffb072", "#a9dcff"];
const star = (n: number, spread = 46): Omit<Part, "id">[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (Math.PI * 2 * i) / n + r(-0.3, 0.3);
    return { kind: "star", dx: Math.cos(a) * r(spread * 0.6, spread), dy: Math.sin(a) * r(spread * 0.6, spread) - 14, rot: r(-160, 160), sz: r(6, 10), dl: r(0, 0.2), color: GOLD[Math.floor(Math.random() * GOLD.length)] };
  });

/** Efek partikel khas tiap karakter (satuan: % lebar maskot). */
function fxFor(id: string): Omit<Part, "id">[] {
  switch (id) {
    case "jas":
      return [{ kind: "emoji", ch: "👍", dx: 0, dy: -66, rot: 0, sz: 15, dl: 0.12 }, ...star(6)];
    case "ninja":
      return [
        { kind: "shuriken", dx: 58, dy: -12, rot: 900, sz: 12, dl: 0.42 },
        { kind: "shuriken", dx: 46, dy: -40, rot: -900, sz: 11, dl: 0.48 },
        { kind: "shuriken", dx: -52, dy: -28, rot: 900, sz: 11, dl: 0.54 },
        ...Array.from({ length: 6 }, () => ({ kind: "puff" as const, dx: r(-16, 16), dy: r(-26, -4), rot: 0, sz: r(13, 22), dl: r(0.3, 0.45) })),
      ];
    case "paket":
      return [
        ...Array.from({ length: 4 }, () => ({ kind: "emoji" as const, ch: "📦", dx: r(-40, 40), dy: r(-72, -50), rot: r(-90, 90), sz: 11, dl: r(0.1, 0.35), arc: true })),
        ...star(4),
      ];
    case "pemancing":
      return [
        { kind: "emoji", ch: "🐟", dx: 54, dy: -76, rot: 40, sz: 15, dl: 0.25, arc: true },
        ...Array.from({ length: 7 }, () => ({ kind: "drop" as const, dx: r(-34, 34), dy: r(-56, -28), rot: 0, sz: r(4, 6), dl: r(0.2, 0.5), arc: true })),
      ];
    default: // petani
      return [
        ...["🥕", "🍅", "🥬", "🥕", "🍅"].map((ch) => ({ kind: "emoji" as const, ch, dx: r(-44, 44), dy: r(-78, -52), rot: r(-120, 120), sz: 11, dl: r(0.75, 1.0), arc: true })),
        ...star(4).map((p) => ({ ...p, dl: 0.8 })),
      ];
  }
}

export default function Mascot({ pose = "wave", size = 160, className = "", skin, onClick, title, interactive, delay = 0 }: {
  pose?: Pose; size?: number; className?: string; skin?: string; onClick?: () => void; title?: string; interactive?: boolean; delay?: number;
}) {
  const ctx = useContext(SkinContext);
  const want = skin ?? ctx;
  const ch = SKINS.find((k) => k.id === want) ?? SKINS.find((k) => k.id === DEFAULT_SKIN)!;
  const live = interactive ?? size >= 56;
  const [playing, setPlaying] = useState(false);
  const [parts, setParts] = useState<Part[]>([]);
  const [say, setSay] = useState<string | null>(null);
  const busy = useRef(false);
  const pid = useRef(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);

  const click = () => {
    onClick?.();
    if (!live || busy.current) return;
    busy.current = true;
    setPlaying(true);
    const made = fxFor(ch.id).map((p) => ({ ...p, id: ++pid.current }));
    setParts(made);
    setSay(ch.say);
    timers.current.push(window.setTimeout(() => { setPlaying(false); setParts([]); setSay(null); busy.current = false; }, ch.dur + 700));
  };

  // Ukuran kecil (logo, chip): cukup wajah karakter.
  if (size < 56) {
    return (
      <span className={`mascot mc mc-face ${className}`} data-ch={ch.id} style={{ width: size, height: size, flex: "0 0 auto" }} title={title} onClick={onClick}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/mascots/avatar-${ch.id}.webp`} alt="" width={size} height={size} draggable={false} />
      </span>
    );
  }

  const bh = (94 * ch.h) / MAX_H; // tinggi sprite (% tinggi kotak)
  if (ch.still) {
    // Satu gambar utuh (belum berlapis): hanya animasi idle (masuk, napas, goyang halus). Tidak ada aksi klik.
    return (
      <div className={`mascot mc mc-still ${className}`} data-ch={ch.id} data-pose={pose} title={title} onClick={onClick}
        style={{ width: size, height: size, flex: "0 0 auto", "--delay": `${-delay}s` } as CSSProperties}>
        <span className="mc-still-in"><span className="mc-still-sway">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="mc-still-img" src={`/mascots/${ch.id}.webp`} alt="" draggable={false} loading="lazy" style={{ height: `${Math.min(bh, (96 * ch.h) / ch.w)}%` }} />
        </span></span>
      </div>
    );
  }
  const bw = (94 * ch.w) / MAX_H; // lebar sprite (% lebar kotak)
  const src = `/mascots/${ch.id}.webp`;
  return (
    <div className={`mascot mc${live ? " live" : ""}${playing ? " mc-play" : ""} ${className}`} data-ch={ch.id} data-pose={pose} title={title} onClick={click}
      style={{ width: size, height: size, flex: "0 0 auto", "--wy": ch.waist, "--delay": `${-delay}s` } as CSSProperties}>
      <span className="mc-shadow" />
      <span className="mc-pose"><span className="mc-act"><span className="mc-sway">
        <span className="mc-body" style={{ width: `${bw}%`, height: `${bh}%`, left: `${(100 - bw) / 2}%` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="mc-lower" src={src} alt="" draggable={false} />
          <span className="mc-upbox">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="mc-upimg" src={src} alt="" draggable={false} />
            {ch.arms.map((a) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={a.name} className={`mc-arm a-${a.name}`} src={`/mascots/${ch.id}-${a.name}.webp`} alt="" draggable={false}
                style={{ left: `${a.x}%`, top: `${a.y}%`, width: `${a.w}%`, height: `${a.h}%`, transformOrigin: `${a.px}% ${a.py}%` }} />
            ))}
          </span>
        </span>
      </span></span></span>
      {parts.map((p) => (
        <i key={p.id} className={`mc-p ${p.kind}${p.arc ? " arc" : ""}`}
          style={{ "--dx": p.dx, "--dy": p.dy, "--rot": `${p.rot}deg`, "--sz": p.sz, "--dl": `${p.dl}s`, "--c": p.color ?? "#ffd36b" } as CSSProperties}>
          {p.kind === "star" ? "✦" : p.kind === "emoji" ? p.ch : p.kind === "shuriken" ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l3 7 8-1-6 5 6 5-8-1-3 7-3-7-8 1 6-5-6-5 8 1z" fill="#d6d9e2" stroke="#5d6376" strokeWidth="1.2" strokeLinejoin="round" /><circle cx="12" cy="12" r="2.4" fill="#fff" stroke="#5d6376" strokeWidth="1" /></svg>
          ) : null}
        </i>
      ))}
      {say && size >= 110 && <span className="mc-say">{say}</span>}
    </div>
  );
}
