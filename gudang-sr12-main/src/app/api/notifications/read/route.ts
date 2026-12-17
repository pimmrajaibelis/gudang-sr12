import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { apiError, fail } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

const schema = z.object({ all: z.boolean().optional(), ids: z.array(z.string().max(191)).max(100).optional() });

/** Tandai dibaca: `{ all: true }` untuk semua, atau `{ ids: [...] }` untuk sebagian. Hanya milik sendiri. */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success || (!parsed.data.all && !parsed.data.ids?.length)) return fail("Permintaan tidak valid.");
    await prisma.notification.updateMany({
      where: { userId: user.id, readAt: null, ...(parsed.data.all ? {} : { id: { in: parsed.data.ids } }) },
      data: { readAt: new Date() },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error, "Gagal memperbarui notifikasi.");
  }
}
