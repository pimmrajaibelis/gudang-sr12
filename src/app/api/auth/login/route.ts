import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { isRole } from "@/lib/permissions";
import { checkInStreak } from "@/lib/streak";
import { SESSION_COOKIE, SESSION_TTL_REMEMBER_SECONDS, SESSION_TTL_SECONDS, sessionCookieOptions, signSession } from "@/lib/session";

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(190),
  password: z.string().min(1).max(200),
  remember: z.boolean().optional().default(false),
});

// Pembatas percobaan login sederhana (di memori proses; cukup untuk satu server).
const attempts = new Map<string, { count: number; until: number }>();
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;

function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Email atau password tidak valid." }, { status: 400 });
  const { email, password, remember } = parsed.data;

  const key = `${clientIp(request)}|${email}`;
  const state = attempts.get(key);
  if (state && state.until > Date.now() && state.count >= MAX_FAILS) {
    const minutes = Math.ceil((state.until - Date.now()) / 60000);
    return NextResponse.json({ ok: false, message: `Terlalu banyak percobaan. Coba lagi dalam ${minutes} menit.` }, { status: 429 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const passwordOk = await verifyPassword(password, user?.passwordHash);

  if (!user || !passwordOk || !user.active || !isRole(user.role)) {
    const count = (state && state.until > Date.now() ? state.count : 0) + 1;
    attempts.set(key, { count, until: Date.now() + LOCK_MS });
    return NextResponse.json({ ok: false, message: "Email atau password salah, atau akun nonaktif." }, { status: 401 });
  }

  attempts.delete(key);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  // Login = check-in streak hari ini. Kegagalan streak tidak boleh menghalangi login.
  const streak = await checkInStreak(user.id).catch(() => null);

  const ttl = remember ? SESSION_TTL_REMEMBER_SECONDS : SESSION_TTL_SECONDS;
  const token = await signSession({ uid: user.id, role: user.role, exp: Math.floor(Date.now() / 1000) + ttl });
  const response = NextResponse.json({ ok: true, user: { name: user.name, role: user.role }, streak });
  // Tanpa "ingat saya": cookie sesi (hilang saat browser ditutup), token tetap kedaluwarsa dalam 12 jam.
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(remember ? ttl : undefined));
  return response;
}
