/**
 * Autentikasi sisi server. Sesi dibaca dari cookie bertanda tangan, lalu
 * dicocokkan ulang dengan database supaya perubahan role / penonaktifan
 * akun langsung berlaku.
 */
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { can, isRole, type Permission, type Role } from "./permissions";
import { SESSION_COOKIE, verifySession } from "./session";

export type AuthUser = { id: string; email: string; name: string | null; role: Role };

export class AuthError extends Error {
  constructor(public status: 401 | 403, message: string) {
    super(message);
  }
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.uid },
    select: { id: true, email: true, name: true, role: true, active: true },
  });
  if (!user || !user.active || !isRole(user.role)) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError(401, "Sesi berakhir. Silakan masuk kembali.");
  return user;
}

export async function requirePermission(permission: Permission): Promise<AuthUser> {
  const user = await requireUser();
  if (!can(user.role, permission)) throw new AuthError(403, "Role Anda tidak memiliki akses untuk tindakan ini.");
  return user;
}

/** Dipakai route notifikasi/push yang sudah ada. */
export async function requireUserId(): Promise<string> {
  return (await requireUser()).id;
}

export function authErrorResponse(error: unknown): Response | null {
  if (error instanceof AuthError) {
    return Response.json({ ok: false, message: error.message }, { status: error.status });
  }
  return null;
}
