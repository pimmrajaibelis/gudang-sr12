/**
 * Streak api Dusi — bagian yang dipakai bersama server dan browser (tanpa Prisma).
 *
 * Aturan: satu check-in per hari kalender WIB (login, atau membuka dashboard dengan sesi aktif).
 *  - Check-in di hari berikutnya  -> streak + 1
 *  - Melewatkan satu hari penuh   -> api padam, nyala lagi dari Day 1
 * Ubah ambang evolusi di STAGES[].from (hari ke-berapa tahap itu mulai).
 */
export const STREAK_TZ_OFFSET_HOURS = 7; // WIB (UTC+7)

export type Stage = {
  id: number;
  from: number;
  name: string;
  label: string;
  img: string;
  glow: string;
  skin: string; // warna kulit sekitar mata (untuk kelopak saat tidur / senang)
  ink: string;
  eyes: { l: [number, number]; r: [number, number]; size: number }; // koordinat pada gambar 220x362
};

export const SPRITE_W = 220;
export const SPRITE_H = 362;

export const STAGES: Stage[] = [
  { id: 1, from: 1, name: "Little Spark", label: "Percikan Kecil", img: "/flame/stage-1.png", glow: "#ff9a4d", skin: "#fc892a", ink: "#421304", eyes: { l: [86, 249], r: [139, 249], size: 15 } },
  { id: 2, from: 7, name: "Growing Flame", label: "Api Bertumbuh", img: "/flame/stage-2.png", glow: "#ffab3d", skin: "#feb441", ink: "#4a1705", eyes: { l: [80, 233], r: [144, 232], size: 18.5 } },
  { id: 3, from: 30, name: "Blazing Pet", label: "Api Berkobar", img: "/flame/stage-3.png", glow: "#ffb84d", skin: "#fed06c", ink: "#401308", eyes: { l: [86, 239], r: [150, 239], size: 19 } },
  { id: 4, from: 100, name: "Mystic Flame", label: "Api Mistik", img: "/flame/stage-4.png", glow: "#7fa8ff", skin: "#f7d5ab", ink: "#330e08", eyes: { l: [80, 240], r: [143, 240], size: 19 } },
  { id: 5, from: 365, name: "Legendary Inferno", label: "Inferno Legendaris", img: "/flame/stage-5.png", glow: "#d85bd0", skin: "#ef60d3", ink: "#3a062f", eyes: { l: [76, 239], r: [139, 240], size: 20 } },
  { id: 6, from: 1000, name: "Eternal Flame", label: "Api Abadi", img: "/flame/stage-6.png", glow: "#b58cff", skin: "#e1d5e0", ink: "#0f132f", eyes: { l: [79, 241], r: [139, 242], size: 19 } },
];

export const MAX_STREAK_DISPLAY = 1000;

/** Indeks tahap (0..5) untuk streak hari ke-n. */
export function stageIndexForDay(day: number): number {
  let idx = 0;
  STAGES.forEach((s, i) => { if (day >= s.from) idx = i; });
  return idx;
}

/** Tahap berikutnya dan sisa hari menuju evolusi (null kalau sudah tahap terakhir). */
export function nextStageInfo(day: number): { stage: Stage; daysLeft: number; progress: number } | null {
  const idx = stageIndexForDay(day);
  const next = STAGES[idx + 1];
  if (!next) return null;
  const cur = STAGES[idx];
  const span = next.from - cur.from;
  return { stage: next, daysLeft: next.from - day, progress: Math.min(1, Math.max(0, (day - cur.from) / span)) };
}

/** Kunci tanggal WIB (YYYY-MM-DD) dari sebuah waktu. */
export function dateKey(now: Date = new Date()): string {
  return new Date(now.getTime() + STREAK_TZ_OFFSET_HOURS * 3600_000).toISOString().slice(0, 10);
}

/** Selisih hari kalender b - a (kunci YYYY-MM-DD). */
export function dayDiff(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

export type StreakEvent = "same_day" | "continued" | "started" | "relit";
export type StreakStatus = "lit" | "at_risk" | "out";

export type StreakState = {
  count: number;
  best: number;
  stage: number; // indeks tahap saat ini
  previousCount: number;
  previousStage: number;
  event: StreakEvent;
  status: StreakStatus;
  today: string;
  lastDate: string | null;
};

export function statusFor(lastDate: string | null, today: string): StreakStatus {
  if (!lastDate) return "out";
  const gap = dayDiff(lastDate, today);
  if (gap <= 0) return "lit";
  if (gap === 1) return "at_risk";
  return "out";
}
