import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail } from "@/lib/api-helpers";
import { finishLogin } from "@/lib/login-session";
import { isRole } from "@/lib/permissions";
import { effectiveStatus, loadForDesktop } from "@/lib/qr-login";

export const dynamic = "force-dynamic";

const schema = z.object({ token: z.string().max(64), secret: z.string().max(128) });

/** Layar login menukar permintaan yang sudah disetujui HP menjadi sesi (sekali pakai). */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Permintaan tidak valid.", 400);
  const row = await loadForDesktop(parsed.data.token, parsed.data.secret);
  if (!row) return fail("QR tidak dikenali.", 404);

  const status = effectiveStatus(row);
  if (status !== "approved" || !row.userId) {
    return fail(status === "expired" ? "QR sudah kedaluwarsa. Muat ulang QR." : "QR belum disetujui di HP.", 409);
  }
  // Tandai terpakai secara atomik: hanya satu permintaan yang boleh berhasil.
  const claimed = await prisma.qrLogin.updateMany({ where: { id: row.id, status: "approved", expiresAt: { gt: new Date() } }, data: { status: "consumed" } });
  if (claimed.count !== 1) return fail("QR sudah dipakai atau kedaluwarsa.", 409);

  const user = await prisma.user.findUnique({ where: { id: row.userId } });
  if (!user || !user.active || !isRole(user.role)) return fail("Akun tidak aktif.", 403);
  return finishLogin(user, row.remember);
}
