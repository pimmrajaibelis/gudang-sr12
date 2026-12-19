import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enqueueNotification } from "@/lib/notifications";

const schema = z.object({
  type: z.enum(["NEW_ORDER", "ORDER_CANCELLED_STOCK_RESTORED", "SYNC_FAILED"]),
  eventId: z.string().min(1).max(120),
  externalOrderId: z.string().optional(),
  detail: z.string().min(1).max(450).optional()
});

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  }

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });

  const input = parsed.data;
  const users = await prisma.user.findMany({ where: { active: true }, select: { id: true } });
  let queued = 0;

  for (const user of users) {
    const result = await enqueueNotification({
      userId: user.id,
      type: input.type,
      dedupeKey: `${input.type}:${user.id}:${input.eventId}`,
      title:
        input.type === "NEW_ORDER" ? "Pesanan Shopee baru" :
        input.type === "ORDER_CANCELLED_STOCK_RESTORED" ? "Pesanan dibatalkan" : "Sinkronisasi gagal",
      body: input.detail ?? (input.externalOrderId ? `Pesanan ${input.externalOrderId}` : "Periksa status integrasi gudang."),
      url: input.type === "SYNC_FAILED" ? "/integrasi" : "/pesanan"
    });
    if (!("skipped" in result) && !("duplicate" in result)) queued++;
  }

  return NextResponse.json({ ok: true, queued });
}
