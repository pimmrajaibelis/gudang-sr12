/**
 * Matriks hak akses GudangSync — 4 role.
 * File ini aman dipakai di browser maupun server (tanpa import Prisma / Node).
 *
 *  OWNER  : semua akses (super admin)
 *  ADMIN  : langsung buka Kasir. Menu: Produk & Stok (hanya lihat), Kasir (penuh), Keluarkan Barang, Keuangan.
 *           Tidak ada Ringkasan, Barang Masuk, Riwayat Stok, Sinkronisasi, Pengguna.
 *  STAFF  : staf gudang; semua menu gudang (Ringkasan, Produk & Stok penuh, Barang Masuk, Keluarkan Barang,
 *           Riwayat Stok, Sinkronisasi) KECUALI Kasir dan Keuangan. Tidak bisa kelola pengguna.
 *  CASHIER: kasir; jual barang, cetak struk, lihat riwayat transaksinya sendiri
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
  "history:view", // lihat Riwayat Stok (mutasi stok)
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ALL: readonly Permission[] = PERMISSIONS;

const MATRIX: Record<Role, readonly Permission[]> = {
  OWNER: ALL,
  // Admin: stok hanya dilihat (tanpa product:write/delete, impor/ekspor, ubah batas), plus Kasir penuh, barang keluar & keuangan.
  ADMIN: ["outgoing:create", "finance:view", "finance:write", "pos:sell", "pos:void"],
  // Staf gudang: semua fitur gudang; tanpa Kasir & Keuangan, tanpa kelola pengguna.
  STAFF: ["product:write", "product:delete", "data:import", "data:export", "outgoing:create", "incoming:create", "settings:threshold", "sync:manage", "history:view"],
  CASHIER: ["pos:sell", "history:view"],
};

export const ROLE_META: Record<Role, { label: string; short: string; desc: string }> = {
  OWNER: { label: "Owner", short: "Owner", desc: "Akses penuh ke semua fitur, termasuk kelola pengguna dan API." },
  ADMIN: { label: "Admin", short: "Admin", desc: "Kasir, lihat stok (tanpa mengubah), barang keluar, dan keuangan. Langsung membuka Kasir." },
  STAFF: { label: "Staf Gudang", short: "Staf", desc: "Semua menu gudang (produk, barang masuk/keluar, riwayat, sinkronisasi). Tanpa Kasir, Keuangan, dan kelola pengguna." },
  CASHIER: { label: "Kasir", short: "Kasir", desc: "Memproses penjualan POS, pembayaran, dan struk. Tidak bisa memberi diskon (%) atau mengubah stok." },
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
  history: "history:view",
  finance: "finance:view",
  pos: "pos:sell",
  sync: "sync:manage",
  settings: null,
  users: "users:manage",
};

/** Menu yang tampil untuk tiap role (di luar itu disembunyikan dan tidak bisa dibuka). */
const VIEW_ACCESS: Record<Role, readonly View[]> = {
  OWNER: ["dashboard", "products", "incoming", "outgoing", "history", "finance", "pos", "sync", "settings", "users"],
  ADMIN: ["products", "outgoing", "finance", "pos", "settings"],
  STAFF: ["dashboard", "products", "incoming", "outgoing", "history", "sync", "settings"],
  CASHIER: ["dashboard", "products", "history", "pos", "settings"],
};

export function canView(role: Role | null | undefined, view: View): boolean {
  if (!role) return false;
  if (!VIEW_ACCESS[role].includes(view)) return false;
  const need = VIEW_RULE[view];
  return need === null || can(role, need);
}

/** Halaman yang langsung terbuka setelah login. Admin langsung ke Kasir. */
export function homeView(role: Role | null | undefined): View {
  return role === "ADMIN" ? "pos" : "dashboard";
}
