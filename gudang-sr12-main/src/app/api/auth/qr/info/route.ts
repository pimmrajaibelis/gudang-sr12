import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { apiError, fail } from "@/lib/api-helpers";
import { describeAgent, effectiveStatus, TOKEN_RE } from "@/lib/qr-login";

export const dynamic = "force-dynamic";

/** Dipanggil halaman /qr di HP (wajib sudah masuk): tampilkan perangkat yang meminta masuk. */
export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const token = new URL(request.url).searchParams.get("t") ?? "";
    if (!TOKEN_RE.test(token)) return fail("Kode QR tidak valid.", 400);
    let row = await prisma.qrLogin.findUnique({ where: { token } });
    if (!row) return fail("Kode QR tidak dikenali.", 404);

    if (row.status === "pending" && effectiveStatus(row) === "pending") {
      await prisma.qrLogin.updateMany({ where: { id: row.id, status: "pending" }, data: { status: "scanned", scannedAt: new Date() } });
      row = (await prisma.qrLogin.findUnique({ where: { token } })) ?? row;
    }
    return NextResponse.json({
      ok: true,
      status: effectiveStatus(row),
      requester: { device: describeAgent(row.reqAgent), ip: row.reqIp, at: row.createdAt.getTime() },
      me: { name: user.name, email: user.email, role: user.role },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return apiError(e);
  }
}
