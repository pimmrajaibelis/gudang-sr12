/**
 * Langkah penutup login (dipakai login email/password dan login QR): catat waktu login, check-in streak,
 * lalu terbitkan cookie sesi.
 */
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { checkInStreak } from "./streak";
import { notifyLogin, safely } from "./inbox";
import type { Role } from "./permissions";
import { SESSION_COOKIE, SESSION_TTL_REMEMBER_SECONDS, SESSION_TTL_SECONDS, sessionCookieOptions, signSession } from "./session";

export async function finishLogin(user: { id: string; name: string | null; email?: string | null; role: Role }, remember: boolean) {
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  // Login = check-in streak hari ini. Kegagalan streak tidak boleh menghalangi login.
  const streak = await checkInStreak(user.id).catch(() => null);

  // Kabari Owner/Admin bahwa Admin/Staf masuk (kotak pesan di header). Gagal kirim tidak boleh menghalangi login.
  await notifyLogin(user).catch(safely("notifyLogin"));

  const ttl = remember ? SESSION_TTL_REMEMBER_SECONDS : SESSION_TTL_SECONDS;
  const token = await signSession({ uid: user.id, role: user.role, exp: Math.floor(Date.now() / 1000) + ttl });
  const response = NextResponse.json({ ok: true, user: { name: user.name, role: user.role }, streak });
  // Tanpa "ingat saya": cookie sesi (hilang saat browser ditutup), token tetap kedaluwarsa dalam 12 jam.
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(remember ? ttl : undefined));
  return response;
}
