import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { apiError, fail } from "@/lib/api-helpers";
import { runSheetSync } from "@/lib/sheet-sync";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ mode: z.enum(["full", "push"]).optional(), force: z.boolean().optional() });

/**
 * Jalankan sinkronisasi Google Sheet ↔ database di server.
 * mode "full" (default): tulis perubahan web ke sheet, lalu gabungkan perubahan sheet ke database.
 * mode "push": hanya tulis perubahan web ke sheet (dipanggil setelah stok diubah di web).
 */
export async function POST(request: Request) {
  try {
    await requireUser();
    const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return fail("Permintaan tidak valid.");
    const summary = await runSheetSync(parsed.data);
    return NextResponse.json({ ok: true, ...summary });
  } catch (error) {
    return apiError(error, "Gagal sinkronisasi Google Sheet.");
  }
}
