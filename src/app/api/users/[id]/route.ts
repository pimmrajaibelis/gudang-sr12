import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authErrorResponse, requirePermission } from "@/lib/auth";
import { hashPassword, passwordIssue } from "@/lib/password";

const patchSchema = z.object({
  role: z.enum(["ADMIN", "STAFF", "CASHIER"]).optional(),
  active: z.boolean().optional(),
  name: z.string().trim().min(1).max(60).optional(),
  password: z.string().max(200).optional(),
});

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const me = await requirePermission("users:manage");
    const { id } = await ctx.params;
    const parsed = patchSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ ok: false, message: "Data tidak valid." }, { status: 400 });

    const target = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!target) return NextResponse.json({ ok: false, message: "Pengguna tidak ditemukan." }, { status: 404 });
    // Akun Owner tidak bisa diubah/dinonaktifkan dari UI agar tidak ada yang terkunci.
    if (target.role === "OWNER" || target.id === me.id) {
      return NextResponse.json({ ok: false, message: "Akun Owner tidak bisa diubah dari sini." }, { status: 403 });
    }

    const data: { role?: "ADMIN" | "STAFF" | "CASHIER"; active?: boolean; name?: string; passwordHash?: string } = {};
    if (parsed.data.role) data.role = parsed.data.role;
    if (typeof parsed.data.active === "boolean") data.active = parsed.data.active;
    if (parsed.data.name) data.name = parsed.data.name;
    if (parsed.data.password) {
      const issue = passwordIssue(parsed.data.password);
      if (issue) return NextResponse.json({ ok: false, message: issue }, { status: 400 });
      data.passwordHash = await hashPassword(parsed.data.password);
    }
    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true, active: true, lastLoginAt: true, createdAt: true },
    });
    return NextResponse.json({ ok: true, user });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ ok: false, message: "Gagal memperbarui pengguna." }, { status: 500 });
  }
}
