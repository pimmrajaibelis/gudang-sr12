import type { CashShift, Prisma, PrismaClient } from "@prisma/client";

type Db = PrismaClient | Prisma.TransactionClient;

export type ShiftDTO = {
  id: string; cashierName: string; openedAt: string; closedAt: string | null;
  openingCash: number; cashSales: number; otherSales: number; saleCount: number; voidedCount: number; cashRefunds: number;
  expectedCash: number; countedCash: number | null; difference: number | null; note: string;
};

/**
 * Angka shift dihitung dari transaksi kasir yang sama pada rentang [openedAt, until].
 * Uang di laci = uang awal + penjualan tunai (yang tidak dibatalkan) − pengembalian dana tunai yang diproses kasir ini.
 * Transfer & QRIS tidak masuk laci, jadi hanya ditampilkan sebagai informasi.
 */
export async function shiftTotals(db: Db, shift: Pick<CashShift, "cashierId" | "openedAt" | "openingCash">, until: Date) {
  const window = { gte: shift.openedAt, lte: until };
  const [sales, refunds] = await Promise.all([
    db.sale.findMany({ where: { cashierId: shift.cashierId, createdAt: window }, select: { method: true, total: true, voidedAt: true } }),
    db.saleReturn.findMany({ where: { createdById: shift.cashierId, refundMethod: "Tunai", createdAt: window }, select: { refund: true } }),
  ]);
  let cashSales = 0, otherSales = 0, saleCount = 0, voidedCount = 0;
  for (const s of sales) {
    if (s.voidedAt) { voidedCount++; continue; }
    saleCount++;
    if (s.method === "Tunai") cashSales += s.total; else otherSales += s.total;
  }
  const cashRefunds = refunds.reduce((t, r) => t + r.refund, 0);
  return { cashSales, otherSales, saleCount, voidedCount, cashRefunds, expectedCash: shift.openingCash + cashSales - cashRefunds };
}

export const toShiftDTO = (s: CashShift, live?: Awaited<ReturnType<typeof shiftTotals>>): ShiftDTO => ({
  id: s.id, cashierName: s.cashierName, openedAt: s.openedAt.toISOString(), closedAt: s.closedAt ? s.closedAt.toISOString() : null,
  openingCash: s.openingCash,
  cashSales: live?.cashSales ?? s.cashSales ?? 0, otherSales: live?.otherSales ?? s.otherSales ?? 0,
  saleCount: live?.saleCount ?? s.saleCount ?? 0, voidedCount: live?.voidedCount ?? s.voidedCount ?? 0,
  cashRefunds: live?.cashRefunds ?? s.cashRefunds ?? 0, expectedCash: live?.expectedCash ?? s.expectedCash ?? s.openingCash,
  countedCash: s.countedCash, difference: s.difference, note: s.note ?? "",
});
