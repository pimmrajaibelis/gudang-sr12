import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";

const schema = z.object({
  subscription: z.object({
    endpoint: z.string().url().max(191),
    keys: z.object({
      p256dh: z.string().min(1).max(255),
      auth: z.string().min(1).max(255)
    })
  }),
  userAgent: z.string().max(500).optional()
});

export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Data subscription tidak valid." }, { status: 400 });

    const { subscription, userAgent } = parsed.data;
    await prisma.pushSubscription.upsert({
      where: { user_endpoint_unique: { userId, endpoint: subscription.endpoint } },
      update: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth, userAgent },
      create: {
        userId,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        userAgent
      }
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Tidak terautentikasi atau autentikasi belum dikonfigurasi." }, { status: 401 });
  }
}
