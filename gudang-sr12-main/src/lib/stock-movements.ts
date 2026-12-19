import type { Prisma, StockMovement } from "@prisma/client";

/**
 * Riwayat mutasi stok fisik. Setiap jalur yang mengubah Product.stock mencatat satu baris di sini
 * (di transaksi yang sama dengan perubahan stoknya, jadi angka dan riwayatnya tidak bisa berselisih).
 */
export const MOVEMENT_TYPES = ["INITIAL", "OUT", "ADJUST", "IMPORT", "SHEET", "DELETE", "SALE", "VOID", "RETURN", "IN"] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

/** Alasan barang masuk: NEW = barang baru datang, RETURN = barang retur kembali ke gudang. */
export const INCOMING_REASONS = ["NEW", "RETURN"] as const;
export type IncomingReason = (typeof INCOMING_REASONS)[number];

export const MOVEMENT_LABEL: Record<MovementType, string> = {
  INITIAL: "Stok awal",
  OUT: "Barang keluar",
  ADJUST: "Koreksi stok",
  IMPORT: "Impor data",
  SHEET: "Google Sheet",
  DELETE: "Produk dihapus",
  SALE: "Penjualan kasir",
  VOID: "Batal transaksi kasir",
  RETURN: "Retur pelanggan",
  IN: "Barang masuk",
};

export const isMovementType = (v: unknown): v is MovementType => typeof v === "string" && (MOVEMENT_TYPES as readonly string[]).includes(v);

export type MovementInput = {
  sku: string; name: string; type: MovementType; before: number; after: number;
  productId?: string | null; reason?: string | null; ref?: string | null;
  user?: { id: string; name: string | null; email: string } | null;
  /** Nama pelaku bila bukan pengguna (mis. "Google Sheet"). */
  actor?: string;
  at?: Date;
};

const clip = (v: string | null | undefined, n: number) => { const t = (v ?? "").trim(); return t ? t.slice(0, n) : null; };

/** Bentuk data satu baris riwayat (tanpa productId bila dibuat lewat relasi bersarang). */
export function movementFields(i: MovementInput) {
  return {
    sku: i.sku.slice(0, 100), name: i.name.slice(0, 300), type: i.type,
    delta: i.after - i.before, before: i.before, after: i.after,
    reason: clip(i.reason, 255), ref: clip(i.ref, 60),
    userId: i.user?.id ?? null, userName: clip(i.user ? i.user.name || i.user.email : i.actor, 120),
    ...(i.at ? { createdAt: i.at } : {}),
  };
}

export const movementData = (i: MovementInput): Prisma.StockMovementCreateManyInput => ({ ...movementFields(i), productId: i.productId ?? null });

/** Perubahan nol tidak perlu dicatat, kecuali stok awal produk baru. */
export const worthLogging = (i: Pick<MovementInput, "type" | "before" | "after">) => i.after !== i.before;

export type MovementDTO = {
  id: string; productId: string; sku: string; name: string; type: MovementType; delta: number; before: number; after: number;
  reason: string; ref: string; userName: string; createdAt: string;
};

export const toMovementDTO = (m: StockMovement): MovementDTO => ({
  id: m.id, productId: m.productId ?? "", sku: m.sku, name: m.name, type: isMovementType(m.type) ? m.type : "ADJUST",
  delta: m.delta, before: m.before, after: m.after, reason: m.reason ?? "", ref: m.ref ?? "", userName: m.userName ?? "Sistem",
  createdAt: m.createdAt.toISOString(),
});
