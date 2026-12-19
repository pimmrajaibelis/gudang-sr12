import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authErrorResponse, requireUser } from "@/lib/auth";
import { fetchSheetProducts, pushToSheet, SheetError } from "@/lib/sheet-source";

export const dynamic = "force-dynamic";

const pushSchema = z.object({
  sheet: z.string().min(1).max(200),
  updates: z.array(z.object({
    sku: z.string().min(1).max(100),
    row: z.number().int().min(1).max(200000),
    col: z.number().int().min(1).max(2000),
    name: z.string().min(1).max(300),
    stock: z.number().int().min(0).max(10_000_000),
    expect: z.number().int().min(0).max(10_000_000).optional(),
  })).min(1).max(300),
});

function failure(error: unknown, fallback: string) {
  const denied = authErrorResponse(error);
  if (denied) return denied;
  const status = error instanceof SheetError ? error.status : 502;
  return NextResponse.json({ ok: false, message: error instanceof Error ? error.message : fallback }, { status });
}

/** Baca tabel stok dari Google Sheet (tanpa mengubah database). Penggabungan ke database ada di /api/sheet-sync/run. */
export async function GET() {
  try {
    await requireUser();
    const data = await fetchSheetProducts();
    return NextResponse.json({ ok: true, sheet: data.sheet, count: data.products.length, products: data.products, writable: data.writable, fetchedAt: data.fetchedAt });
  } catch (error) {
    return failure(error, "Gagal membaca Google Sheet.");
  }
}

/** Web → Google Sheet: tulis stok yang diubah di web ke sel STOK AKHIR di spreadsheet. */
export async function POST(request: NextRequest) {
  try {
    await requireUser();
    const parsed = pushSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ ok: false, message: "Format data stok tidak valid." }, { status: 400 });
    const results = await pushToSheet(parsed.data.sheet, parsed.data.updates);
    return NextResponse.json({ ok: true, results });
  } catch (error) {
    return failure(error, "Gagal menulis ke Google Sheet.");
  }
}
