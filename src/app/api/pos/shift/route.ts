import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { apiError, fail, firstIssue, HttpError } from "@/lib/api-helpers";
import { shiftTotals, toShiftDTO } from "@/lib/pos-shift";

export const dynamic = "force-dynamic";

/** Shift terbuka milik pengguna ini (dengan angka berjalan) + riwayat shift. Owner/Admin melihat shift semua kasir. */
export async function GET() {
  try {
    const user = await requirePermission("pos:sell");
    const open = await prisma.cashShift.findFirst({ where: { cashierId: user.id, closedAt: null } });
    const current = open ? toShiftDTO(open, await shiftTotals(prisma, open, new Date())) : null;
    const history = await prisma.cashShift.findMany({
      where: { closedAt: { not: null }, ...(can(user.role, "pos:void") ? {} : { cashierId: user.id }) },
      orderBy: { closedAt: "desc" }, take: 30,
    });
    return NextResponse.json({ ok: true, current, history: history.map((s) => toShiftDTO(s)) });
  } catch (error) {
    return apiError(error, "Gagal memuat shift kasir.");
  }
}

const openSchema = z.object({ openingCash: z.number({ error: "Isi uang awal laci." }).int("Uang awal harus bilangan bulat.").min(0, "Uang awal tidak boleh negatif.").max(1_000_000_000) });

/** Buka kasir dengan uang awal di laci. */
export async function POST(request: Request) {
  try {
    const user = await requirePermission("pos:sell");
    const parsed = openSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    try {
      const shift = await prisma.cashShift.create({ data: { cashierId: user.id, cashierName: (user.name || user.email).slice(0, 120), openKey: user.id, openingCash: parsed.data.openingCash } });
      return NextResponse.json({ ok: true, current: toShiftDTO(shift, await shiftTotals(prisma, shift, new Date())) }, { status: 201 });
    } catch (e) {
      if ((e as { code?: string }).code === "P2002") throw new HttpError(409, "Anda masih punya shift yang terbuka.");
      throw e;
    }
  } catch (error) {
    return apiError(error, "Gagal membuka kasir.");
  }
}

const closeSchema = z.object({
  countedCash: z.number({ error: "Isi hasil hitung uang di laci." }).int("Uang harus bilangan bulat.").min(0, "Uang tidak boleh negatif.").max(1_000_000_000),
  note: z.string().trim().max(255).optional(),
});

/** Tutup kasir: hitung uang yang seharusnya ada, bandingkan dengan hasil hitung fisik. Selisih wajib diberi catatan. */
export async function PATCH(request: Request) {
  try {
    const user = await requirePermission("pos:sell");
    const parsed = closeSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(firstIssue(parsed.error));
    const { countedCash } = parsed.data;
    const note = parsed.data.note ?? "";
    const now = new Date();
    const closed = await prisma.$transaction(async (tx) => {
      const open = await tx.cashShift.findFirst({ where: { cashierId: user.id, closedAt: null } });
      if (!open) throw new HttpError(409, "Tidak ada shift yang terbuka.");
      const t = await shiftTotals(tx, open, now);
      const difference = countedCash - t.expectedCash;
      if (difference !== 0 && note.length < 3) throw new HttpError(400, "Ada selisih uang. Isi catatan penyebabnya sebelum menutup kasir.");
      const { count } = await tx.cashShift.updateMany({
        where: { id: open.id, closedAt: null },
        data: { closedAt: now, openKey: null, cashSales: t.cashSales, otherSales: t.otherSales, saleCount: t.saleCount, voidedCount: t.voidedCount, cashRefunds: t.cashRefunds, expectedCash: t.expectedCash, countedCash, difference, note: note || null },
      });
      if (!count) throw new HttpError(409, "Shift sudah ditutup.");
      return tx.cashShift.findUniqueOrThrow({ where: { id: open.id } });
    });
    return NextResponse.json({ ok: true, shift: toShiftDTO(closed) });
  } catch (error) {
    return apiError(error, "Gagal menutup kasir.");
  }
}
