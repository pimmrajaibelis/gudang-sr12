import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { apiError, fail } from "@/lib/api-helpers";
import { effectiveStatus, QR_CONSUME_MS, TOKEN_RE } from "@/lib/qr-login";

export const dynamic = "force-dynamic";

const schema = z.object({ token: z.string().regex(TOKEN_RE), approve: z.boolean() });

/** HP yang sudah masuk menyetujui (atau menolak) permintaan masuk dari layar lain. */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("Permintaan tidak valid.", 400);
    const { token, approve } = parsed.data;

    const row = await prisma.qrLogin.findUnique({ where: { token } });
    if (!row) return fail("Kode QR tidak dikenali.", 404);
    const status = effectiveStatus(row);
    if (status !== "pending" && status !== "scanned") {
      return fail(status === "expired" ? "Kode QR sudah kedaluwarsa. Minta QR baru di layar login." : "Kode QR ini sudah diproses.", 409);
    }
    const now = new Date();
    const res = await prisma.qrLogin.updateMany({
      where: { id: row.id, status: { in: ["pending", "scanned"] }, expiresAt: { gt: now } },
      data: approve
        ? { status: "approved", userId: user.id, approvedAt: now, expiresAt: new Date(now.getTime() + QR_CONSUME_MS) }
        : { status: "denied" },
    });
    if (res.count !== 1) return fail("Kode QR ini sudah diproses atau kedaluwarsa.", 409);
    return NextResponse.json({ ok: true, status: approve ? "approved" : "denied" });
  } catch (e) {
    return apiError(e);
  }
}
