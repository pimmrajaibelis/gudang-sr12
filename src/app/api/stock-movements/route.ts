import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { apiError, fail } from "@/lib/api-helpers";
import { isMovementType, MOVEMENT_LABEL, toMovementDTO } from "@/lib/stock-movements";

export const dynamic = "force-dynamic";

const ORDER = [{ createdAt: "desc" as const }, { id: "desc" as const }];

/** Tanggal "YYYY-MM-DD" dibaca sebagai hari di zona waktu WIB (gudang di Indonesia). */
function dayStart(v: string | null) { return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00+07:00`) : null; }
function dayEnd(v: string | null) { return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T23:59:59.999+07:00`) : null; }

/** Bumbu aman untuk CSV: cegah rumus Excel (=, +, -, @) dari teks yang diketik pengguna. */
const csvText = (v: string | number) => {
  let t = String(v);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return `"${t.replace(/"/g, '""')}"`;
};

/**
 * Riwayat mutasi stok (semua role yang sudah login boleh melihat).
 * Filter: sku, q (cari), type, from, to (YYYY-MM-DD). Halaman berikutnya: cursor. `format=csv` untuk ekspor (izin ekspor data).
 */
export async function GET(request: Request) {
  try {
    const sp = new URL(request.url).searchParams;
    const csv = sp.get("format") === "csv";
    if (csv) await requirePermission("data:export"); else await requirePermission("history:view");

    const where: Prisma.StockMovementWhereInput = {};
    const sku = sp.get("sku")?.trim();
    const q = sp.get("q")?.trim();
    const type = sp.get("type");
    if (sku) where.sku = sku;
    if (q) where.OR = ["sku", "name", "reason", "ref", "userName"].map((k) => ({ [k]: { contains: q.slice(0, 80) } }));
    if (type) { if (!isMovementType(type)) return fail("Jenis mutasi tidak dikenal."); where.type = type; }
    const gte = dayStart(sp.get("from")); const lte = dayEnd(sp.get("to"));
    if (gte || lte) where.createdAt = { ...(gte ? { gte } : {}), ...(lte ? { lte } : {}) };

    if (csv) {
      const rows = await prisma.stockMovement.findMany({ where, orderBy: ORDER, take: 5000 });
      const when = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
      const head = ["Waktu", "SKU", "Produk", "Jenis", "Perubahan", "Stok sebelum", "Stok sesudah", "Oleh", "Keterangan", "Referensi"];
      const lines = rows.map((m) => {
        const d = toMovementDTO(m);
        return [csvText(when.format(m.createdAt)), csvText(d.sku), csvText(d.name), csvText(MOVEMENT_LABEL[d.type]), d.delta, d.before, d.after, csvText(d.userName), csvText(d.reason), csvText(d.ref)].join(",");
      });
      return new Response("\uFEFF" + [head.map(csvText).join(","), ...lines].join("\r\n"), {
        headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="Riwayat-Stok.csv"', "Cache-Control": "no-store" },
      });
    }

    const limit = Math.min(Math.max(Number(sp.get("limit")) || 50, 1), 200);
    const cursor = sp.get("cursor");
    const [rows, count, inSum, outSum] = await Promise.all([
      prisma.stockMovement.findMany({ where, orderBy: ORDER, take: limit + 1, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) }),
      prisma.stockMovement.count({ where }),
      prisma.stockMovement.aggregate({ where: { ...where, delta: { gt: 0 } }, _sum: { delta: true } }),
      prisma.stockMovement.aggregate({ where: { ...where, delta: { lt: 0 } }, _sum: { delta: true } }),
    ]);
    const page = rows.slice(0, limit);
    return NextResponse.json({
      ok: true,
      movements: page.map(toMovementDTO),
      nextCursor: rows.length > limit ? page[page.length - 1].id : null,
      totals: { count, in: inSum._sum.delta ?? 0, out: Math.abs(outSum._sum.delta ?? 0) },
    });
  } catch (error) {
    return apiError(error, "Gagal memuat riwayat stok.");
  }
}
