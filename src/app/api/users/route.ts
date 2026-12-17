import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authErrorResponse, requirePermission } from "@/lib/auth";
import { hashPassword, passwordIssue } from "@/lib/password";

const createSchema = z.object({
  name: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().email().max(190),
  // Owner tidak bisa dibuat lewat UI — hanya lewat seed. Hanya 2 role lain yang bisa ditambahkan.
  role: z.enum(["ADMIN", "STAFF", "CASHIER"]),
  password: z.string().max(200),
});

export async function GET() {
  try {
    await requirePermission("users:manage");
    const users = await prisma.user.findMany({
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      select: { id: true, name: true, email: true, role: true, active: true, lastLoginAt: true, createdAt: true },
    });
    return NextResponse.json({ ok: true, users });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ ok: false, message: "Gagal memuat pengguna." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requirePermission("users:manage");
    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ ok: false, message: "Nama, email, role, atau password tidak valid." }, { status: 400 });
    const issue = passwordIssue(parsed.data.password);
    if (issue) return NextResponse.json({ ok: false, message: issue }, { status: 400 });
    if (await prisma.user.findUnique({ where: { email: parsed.data.email } })) {
      return NextResponse.json({ ok: false, message: "Email sudah terdaftar." }, { status: 409 });
    }
    const user = await prisma.user.create({
      data: { name: parsed.data.name, email: parsed.data.email, role: parsed.data.role, passwordHash: await hashPassword(parsed.data.password) },
      select: { id: true, name: true, email: true, role: true, active: true, lastLoginAt: true, createdAt: true },
    });
    return NextResponse.json({ ok: true, user }, { status: 201 });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ ok: false, message: "Gagal menambah pengguna." }, { status: 500 });
  }
}
