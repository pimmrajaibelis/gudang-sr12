import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { webpush } from "@/lib/web-push";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  }
  if (!process.env.VAPID_PRIVATE_KEY || !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) {
    return NextResponse.json({ error: "Kunci VAPID belum dikonfigurasi." }, { status: 503 });
  }

  const jobs = await prisma.notification.findMany({
    where: { status: { in: ["PENDING", "FAILED"] }, attempts: { lt: 8 } },
    orderBy: { createdAt: "asc" },
    take: 50
  });

  let sent = 0;
  for (const job of jobs) {
    const subscriptions = await prisma.pushSubscription.findMany({ where: { userId: job.userId } });
    let successForAnySubscription = false;
    let lastError = "";

    for (const sub of subscriptions) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title: job.title, body: job.body, url: job.url, notificationId: job.id }),
          { TTL: 60 * 60 }
        );
        successForAnySubscription = true;
      } catch (error) {
        const statusCode = typeof error === "object" && error && "statusCode" in error ? Number(error.statusCode) : 0;
        lastError = error instanceof Error ? error.message.slice(0, 900) : "Push gagal";
        if (statusCode === 404 || statusCode === 410) {
          await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => undefined);
        }
      }
    }

    await prisma.notification.update({
      where: { id: job.id },
      data: {
        status: successForAnySubscription ? "SENT" : "FAILED",
        sentAt: successForAnySubscription ? new Date() : null,
        attempts: { increment: 1 },
        lastError: successForAnySubscription ? null : (lastError || "Tidak ada perangkat yang berlangganan")
      }
    });
    if (successForAnySubscription) sent++;
  }

  return NextResponse.json({ ok: true, processed: jobs.length, sent });
}
