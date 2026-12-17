import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail } from "@/lib/api-helpers";
import { clientIp, newToken, QR_TTL_MS, qrBase, qrPath, sha256 } from "@/lib/qr-login";

export const dynamic = "force-dynamic";

// Pembatas sederhana (di memori proses): maksimal 12 QR per IP per 5 menit.
const hits = new Map<string, number[]>();

export async function POST(request: Request) {
  const now = Date.now();
  const ip = clientIp(request);
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 5 * 60_000);
  if (recent.length >= 12) return fail("Terlalu sering meminta QR. Coba lagi beberapa menit lagi.", 429);
  hits.set(ip, [...recent, now]);

  const body = (await request.json().catch(() => null)) as { remember?: unknown } | null;
  const token = newToken(24);
  const secret = newToken(32);
  const expiresAt = new Date(now + QR_TTL_MS);
  await prisma.qrLogin.create({
    data: {
      token, secretHash: sha256(secret), remember: body?.remember === true, reqIp: ip,
      reqAgent: (request.headers.get("user-agent") ?? "").slice(0, 255), expiresAt,
    },
  });
  // Bersih-bersih permintaan lama (tidak perlu ditunggu).
  void prisma.qrLogin.deleteMany({ where: { expiresAt: { lt: new Date(now - 60 * 60_000) } } }).catch(() => {});

  const { base, host, reachable, note } = qrBase(request);
  const qr = qrPath(`${base}/qr?t=${token}`);
  return NextResponse.json({ ok: true, token, secret, expiresAt: expiresAt.getTime(), qr, host, reachable, note }, { headers: { "Cache-Control": "no-store" } });
}
