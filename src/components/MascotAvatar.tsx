"use client";
export const AVATARS = [
  { id: "jas", label: "Jas", bg: "#cfe0ee" },
  { id: "ninja", label: "Ninja", bg: "#fbe3cf" },
  { id: "paket", label: "Paket", bg: "#f7e2a4" },
  { id: "pemancing", label: "Pemancing", bg: "#cfe8dc" },
  { id: "petani", label: "Petani", bg: "#f3ead6" },
  { id: "belanja", label: "Belanja", bg: "#f8d7dc" },
  { id: "gomilku", label: "GoMilku", bg: "#d6e6f7" },
  { id: "balerina", label: "Balerina", bg: "#fbd9e8" },
  { id: "hijabi", label: "Hijabi", bg: "#fbd3dd" },
  { id: "tani", label: "Tani", bg: "#dcebc8" },
  { id: "butcher", label: "The Butcher", bg: "#e6d8cf" },
  { id: "myers", label: "Michael Myers", bg: "#d9dfe9" },
  { id: "jason", label: "Jason", bg: "#dfe6d6" },
  { id: "veil", label: "The Veil", bg: "#e0d6e4" },
  { id: "valen-cowo", label: "Cowo Valentine", bg: "#fbd3dd" },
  { id: "valen-cewe", label: "Cewe Valentine", bg: "#f6c4cc" },
  { id: "ramadan-cowo", label: "Cowo Ramadan", bg: "#d5ecd9" },
  { id: "ramadan-cewe", label: "Cewe Ramadan", bg: "#c9e4d2" }
] as const;
type P = { avatar: string; photo?: string; name: string; color: string };
const INK = "#3a3532";

/** Avatar profil: wajah salah satu dari delapan belas karakter maskot, foto unggahan, atau inisial. */
export default function ProfileAvatar({ profile, size = 40 }: { profile: P; size?: number }) {
  if (profile.avatar === "photo" && profile.photo) return <img src={profile.photo} alt="" width={size} height={size} style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", display: "block" }} />;
  if (profile.avatar === "initials") {
    const t = (profile.name.trim() || "GS").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
    return <span style={{ width: size, height: size, borderRadius: "50%", background: profile.color, display: "grid", placeItems: "center", fontFamily: "Fredoka,sans-serif", fontWeight: 600, fontSize: size * 0.4, color: INK }}>{t}</span>;
  }
  const a = AVATARS.find((x) => x.id === profile.avatar) ?? AVATARS[2];
  return (
    <span aria-hidden="true" style={{ width: size, height: size, borderRadius: "50%", background: a.bg, display: "block", overflow: "hidden" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/mascots/avatar-${a.id}.webp`} alt="" width={size} height={size} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
    </span>
  );
}
