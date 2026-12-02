import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";

const schema = z.object({ endpoint: z.string().url().max(191) });

export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Endpoint tidak valid." }, { status: 400 });

    await prisma.pushSubscription.deleteMany({
      where: { userId, endpoint: parsed.data.endpoint }
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Tidak terautentikasi atau autentikasi belum dikonfigurasi." }, { status: 401 });
  }
}
