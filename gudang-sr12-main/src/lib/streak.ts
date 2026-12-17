/**
 * Logika streak sisi server. Idempoten per hari dan aman terhadap permintaan paralel
 * (mis. login + dashboard yang memuat hampir bersamaan): penulisan memakai updateMany
 * bersyarat sehingga satu hari hanya menambah streak satu kali.
 */
import { prisma } from "./prisma";
import { dateKey, dayDiff, stageIndexForDay, statusFor, type StreakEvent, type StreakState } from "./streak-shared";

type Row = { streakCount: number; bestStreak: number; lastStreakDate: string | null };
const select = { streakCount: true, bestStreak: true, lastStreakDate: true } as const;

function toState(row: Row, event: StreakEvent, previousCount: number, today: string): StreakState {
  return {
    count: row.streakCount,
    best: row.bestStreak,
    stage: stageIndexForDay(row.streakCount),
    previousCount,
    previousStage: stageIndexForDay(previousCount),
    event,
    status: statusFor(row.lastStreakDate, today),
    today,
    lastDate: row.lastStreakDate,
  };
}

/** Membaca kondisi streak tanpa mengubah apa pun. */
export async function readStreak(userId: string, now = new Date()): Promise<StreakState> {
  const today = dateKey(now);
  const row = await prisma.user.findUnique({ where: { id: userId }, select });
  if (!row) throw new Error("Pengguna tidak ditemukan.");
  const broken = statusFor(row.lastStreakDate, today) === "out";
  return toState({ ...row, streakCount: broken ? 0 : row.streakCount }, "same_day", row.streakCount, today);
}

/** Mencatat check-in hari ini. Mengembalikan peristiwa apa yang terjadi. */
export async function checkInStreak(userId: string, now = new Date()): Promise<StreakState> {
  const today = dateKey(now);
  for (let attempt = 0; attempt < 3; attempt++) {
    const row = await prisma.user.findUnique({ where: { id: userId }, select });
    if (!row) throw new Error("Pengguna tidak ditemukan.");

    const gap = row.lastStreakDate ? dayDiff(row.lastStreakDate, today) : null;
    if (gap !== null && gap <= 0) return toState(row, "same_day", row.streakCount, today);

    let count: number;
    let event: StreakEvent;
    if (gap === null) { count = 1; event = "started"; }
    else if (gap === 1) { count = row.streakCount + 1; event = "continued"; }
    else { count = 1; event = "relit"; } // lewat satu hari penuh -> api padam

    const best = Math.max(row.bestStreak, count);
    const res = await prisma.user.updateMany({
      where: { id: userId, lastStreakDate: row.lastStreakDate },
      data: { streakCount: count, bestStreak: best, lastStreakDate: today },
    });
    if (res.count === 1) {
      return toState({ streakCount: count, bestStreak: best, lastStreakDate: today }, event, row.streakCount, today);
    }
    // Ada permintaan lain yang menulis lebih dulu -> baca ulang (akan menjadi same_day).
  }
  const row = await prisma.user.findUnique({ where: { id: userId }, select });
  if (!row) throw new Error("Pengguna tidak ditemukan.");
  return toState(row, "same_day", row.streakCount, today);
}
