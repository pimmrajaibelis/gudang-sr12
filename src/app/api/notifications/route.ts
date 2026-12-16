import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { apiError } from "@/lib/api-helpers";
import type { InboxItem } from "@/lib/inbox";

export const dynamic = "force-dynamic";

/** Kotak pesan milik pengguna yang sedang login: 40 terbaru + jumlah yang belum dibaca. */
export async function GET() {
  try {
    const user = await requireUser();
    const [rows, unread] = await Promise.all([
      prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 40 }),
      prisma.notification.count({ where: { userId: user.id, readAt: null } }),
    ]);
    const items: InboxItem[] = rows.map((n) => ({ id: n.id, type: n.type, title: n.title, body: n.body, createdAt: n.createdAt.toISOString(), read: n.readAt !== null }));
    return NextResponse.json({ ok: true, items, unread });
  } catch (error) {
    return apiError(error, "Gagal memuat notifikasi.");
  }
}

/** Hapus semua notifikasi milik pengguna ini. */
export async function DELETE() {
  try {
    const user = await requireUser();
    await prisma.notification.deleteMany({ where: { userId: user.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error, "Gagal menghapus notifikasi.");
  }
}
