import { NextResponse } from "next/server";
import { authErrorResponse, requireUserId } from "@/lib/auth";
import { checkInStreak, readStreak } from "@/lib/streak";

/** Kondisi streak saat ini (tidak mengubah data). */
export async function GET() {
  try {
    const streak = await readStreak(await requireUserId());
    return NextResponse.json({ ok: true, streak }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ ok: false, message: "Gagal membaca streak." }, { status: 500 });
  }
}

/** Check-in hari ini (idempoten: pemanggilan kedua di hari yang sama tidak menambah streak). */
export async function POST() {
  try {
    const streak = await checkInStreak(await requireUserId());
    return NextResponse.json({ ok: true, streak }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ ok: false, message: "Gagal mencatat streak." }, { status: 500 });
  }
}
