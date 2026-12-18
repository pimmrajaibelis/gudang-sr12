/**
 * Matriks hak akses GudangSync — 4 role.
 * File ini aman dipakai di browser maupun server (tanpa import Prisma / Node).
 *
 *  OWNER  : semua akses (super admin)
 *  ADMIN  : kelola produk, keuangan sederhana & barang keluar; TIDAK bisa hapus produk, Sinkronisasi API, kelola pengguna
 *  STAFF  : petugas gudang; lihat stok & keluarkan barang saja
 *  CASHIER: kasir; hanya menu Kasir (POS) — jual barang, cetak struk, lihat riwayat transaksinya sendiri
 */
export const ROLES = ["OWNER", "ADMIN", "STAFF", "CASHIER"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "product:write", // tambah & edit produk
  "product:delete", // hapus produk & hapus semua produk
  "data:import", // impor Excel / CSV
  "data:export", // ekspor Excel / CSV
  "outgoing:create", // buat invoice pengeluaran barang
  "incoming:create", // catat barang masuk (baru / retur) dan tambah stok
  "settings:threshold", // ubah batas stok hampir habis
  "sync:manage", // Sinkronisasi API (token & endpoint)
  "users:manage", // kelola akun pengguna
  "finance:view", // lihat halaman Keuangan (ringkasan & riwayat)
  "finance:write", // catat pemasukan/pengeluaran, konfirmasi pembayaran, koreksi
  "pos:sell", // menu Kasir: transaksi POS & struk
  "pos:void", // Kasir: beri diskon, batalkan transaksi, proses retur, lihat transaksi & shift semua kasir
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ALL: readonly Permission[] = PERMISSIONS;

const MATRIX: Record<Role, readonly Permission[]> = {
  OWNER: ALL,
  ADMIN: ["product:write", "data:import", "data:export", "outgoing:create", "incoming:create", "settings:threshold", "finance:view", "finance:write", "pos:sell", "pos:void"],
  STAFF: ["outgoing:create", "incoming:create"],
  CASHIER: ["pos:sell"],
};

export const ROLE_META: Record<Role, { label: string; short: string; desc: string }> = {
  OWNER: { label: "Owner", short: "Owner", desc: "Akses penuh ke semua fitur, termasuk kelola pengguna dan API." },
  ADMIN: { label: "Admin Gudang", short: "Admin", desc: "Kelola produk dan barang keluar. Tidak bisa hapus produk, Sinkronisasi API, atau kelola pengguna." },
  STAFF: { label: "Staf Gudang", short: "Staf", desc: "Lihat stok dan keluarkan barang. Tidak bisa mengubah data produk." },
  CASHIER: { label: "Kasir", short: "Kasir", desc: "Memproses penjualan POS, pembayaran, dan struk. Tidak bisa memberi diskon atau mengubah stok." },
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function can(role: Role | null | undefined, permission: Permission): boolean {
  return !!role && MATRIX[role].includes(permission);
}

export type View = "dashboard" | "products" | "incoming" | "outgoing" | "history" | "finance" | "pos" | "sync" | "settings" | "users";

const VIEW_RULE: Record<View, Permission | null> = {
  dashboard: null,
  products: null,
  incoming: "incoming:create",
  outgoing: "outgoing:create",
  history: null, // semua role boleh melihat riwayat stok (hanya baca)
  finance: "finance:view",
  pos: "pos:sell",
  sync: "sync:manage",
  settings: null,
  users: "users:manage",
};

export function canView(role: Role | null | undefined, view: View): boolean {
  if (!role) return false;
  const need = VIEW_RULE[view];
  return need === null || can(role, need);
}
