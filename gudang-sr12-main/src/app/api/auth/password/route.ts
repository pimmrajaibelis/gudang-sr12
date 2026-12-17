import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authErrorResponse, requireUser } from "@/lib/auth";
import { hashPassword, passwordIssue, verifyPassword } from "@/lib/password";

const schema = z.object({ current: z.string().min(1).max(200), next: z.string().max(200) });

export async function POST(request: Request) {
  try {
    const me = await requireUser();
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ ok: false, message: "Data tidak valid." }, { status: 400 });
    const issue = passwordIssue(parsed.data.next);
    if (issue) return NextResponse.json({ ok: false, message: issue }, { status: 400 });
    const row = await prisma.user.findUnique({ where: { id: me.id }, select: { passwordHash: true } });
    if (!(await verifyPassword(parsed.data.current, row?.passwordHash))) {
      return NextResponse.json({ ok: false, message: "Password saat ini salah." }, { status: 400 });
    }
    await prisma.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(parsed.data.next) } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ ok: false, message: "Gagal mengganti password." }, { status: 500 });
  }
}
