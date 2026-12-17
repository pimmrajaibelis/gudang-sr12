import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";

const settingsSchema = z.object({
  newOrder: z.boolean(),
  orderCancelled: z.boolean(),
  lowStock: z.boolean(),
  lowStockThreshold: z.number().int().min(1).max(100000),
  syncFailed: z.boolean(),
  loginAlert: z.boolean().optional(),
  stockChange: z.boolean().optional()
});

export async function GET() {
  try {
    const userId = await requireUserId();
    const settings = await prisma.notificationSettings.upsert({
      where: { userId },
      update: {},
      create: { userId }
    });
    return NextResponse.json(settings);
  } catch {
    return NextResponse.json({ error: "Tidak terautentikasi atau autentikasi belum dikonfigurasi." }, { status: 401 });
  }
}

export async function PUT(request: Request) {
  try {
    const userId = await requireUserId();
    const parsed = settingsSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Pengaturan tidak valid." }, { status: 400 });
    }

    const settings = await prisma.notificationSettings.upsert({
      where: { userId },
      update: parsed.data,
      create: { userId, ...parsed.data }
    });
    return NextResponse.json(settings);
  } catch {
    return NextResponse.json({ error: "Tidak terautentikasi atau autentikasi belum dikonfigurasi." }, { status: 401 });
  }
}
