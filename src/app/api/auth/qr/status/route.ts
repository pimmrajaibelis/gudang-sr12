import { NextResponse } from "next/server";
import { fail } from "@/lib/api-helpers";
import { effectiveStatus, loadForDesktop } from "@/lib/qr-login";

export const dynamic = "force-dynamic";

/** Dipoll layar login setiap ~1,5 detik. Hanya pemegang `secret` yang bisa membaca statusnya. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const row = await loadForDesktop(url.searchParams.get("t") ?? "", url.searchParams.get("s") ?? "");
  if (!row) return fail("QR tidak dikenali.", 404);
  return NextResponse.json({ ok: true, status: effectiveStatus(row) }, { headers: { "Cache-Control": "no-store" } });
}
