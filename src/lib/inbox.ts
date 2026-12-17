/**
 * Kotak pesan notifikasi (ikon lonceng di header).
 *
 *  - LOGIN        : Admin / Staf masuk → Owner & Admin lain diberi tahu.
 *  - STOCK_CHANGE : stok berubah (keluar barang, koreksi, impor, sinkron Google Sheet, dst.) → semua pengguna aktif
 *                   selain pelakunya diberi tahu. Perubahan massal (impor / sinkron) digabung jadi SATU notifikasi.
 *
 * Notifikasi ini hanya tampil di aplikasi (status langsung SENT, jadi tidak ikut antrean Web Push).
 * Semua fungsi di sini tidak boleh menggagalkan proses utama: panggil dengan `.catch(() => {})` atau pakai `safely`.
 */
import { randomUUID } from "node:crypto";
import type { NotificationType } from "@prisma/client";
import { prisma } from "./prisma";
import { ROLE_META, type Role } from "./permissions";

/** Siapa yang diberi tahu saat seseorang login. Ubah di sini bila aturannya berubah. */
const LOGIN_WATCHERS: Role[] = ["OWNER", "ADMIN"];
/** Role yang loginnya memicu notifikasi. Login Owner tidak dinotifikasikan. */
const LOGIN_WATCHED: Role[] = ["ADMIN", "STAFF", "CASHIER"];

const nf = new Intl.NumberFormat("id-ID");
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const when = (d: Date) =>
  new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(d).replace(".", ":") + " WIB";

export const safely = (label: string) => (e: unknown) => console.error(`[inbox] ${label} gagal:`, e);

type Recipient = { id: string };

async function recipients(opts: { exceptId?: string | null; roles?: Role[]; flag: "loginAlert" | "stockChange" }): Promise<Recipient[]> {
  const users = await prisma.user.findMany({
    where: { active: true, ...(opts.roles ? { role: { in: opts.roles } } : {}), ...(opts.exceptId ? { id: { not: opts.exceptId } } : {}) },
    select: { id: true, settings: { select: { loginAlert: true, stockChange: true } } },
  });
  // Pengguna yang belum punya baris pengaturan dianggap memakai bawaan (aktif).
  return users.filter((u) => u.settings?.[opts.flag] ?? true).map((u) => ({ id: u.id }));
}

async function deliver(list: Recipient[], type: NotificationType, title: string, body: string, url = "/") {
  if (!list.length) return 0;
  const now = new Date();
  const res = await prisma.notification.createMany({
    data: list.map((r) => ({
      userId: r.id, type, title: clip(title, 160), body: clip(body, 500), url,
      dedupeKey: `${type}:${r.id}:${randomUUID()}`,
      status: "SENT" as const, sentAt: now,
    })),
  });
  return res.count;
}

/** Dipanggil setelah login berhasil (email/password maupun QR). */
export async function notifyLogin(user: { id: string; name: string | null; email?: string | null; role: Role }) {
  if (!LOGIN_WATCHED.includes(user.role)) return 0;
  const who = (user.name && user.name.trim()) || user.email?.split("@")[0] || "Seorang pengguna";
  const list = await recipients({ exceptId: user.id, roles: LOGIN_WATCHERS, flag: "loginAlert" });
  const at = when(new Date());
  const rows: [string, string][] = [["Nama", who], ["Role", ROLE_META[user.role].label]];
  if (user.email) rows.push(["Email", user.email]);
  rows.push(["Waktu login", at]);
  return deliver(list, "LOGIN", `${ROLE_META[user.role].short} ${who} masuk`, compose(`${who} (${ROLE_META[user.role].label}) login pada ${at}.`, rows));
}

export type StockChange = { sku: string; name: string; before: number; after: number; reason?: string | null };
export type StockActor = { id?: string | null; name: string };

/** Isi pesan: ringkasan (jadi pratinjau di daftar) + baris "Label | nilai" (jadi keterangan saat pesan dibuka). */
const compose = (summary: string, rows: [string, string][]) => `${summary}\n\n${rows.map(([k, v]) => `${k} | ${v}`).join("\n")}`;

const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${nf.format(Math.abs(n))}`;

/** Dipanggil setelah stok berubah. `changes` boleh banyak; yang selisihnya nol diabaikan. */
export async function notifyStockChanges(changes: StockChange[], actor: StockActor) {
  const real = changes.filter((c) => c.after !== c.before);
  if (!real.length) return 0;
  const list = await recipients({ exceptId: actor.id ?? null, flag: "stockChange" });

  if (real.length === 1) {
    const c = real[0];
    const verb = c.after > c.before ? "bertambah" : "berkurang";
    return deliver(
      list, "STOCK_CHANGE",
      `Stok ${clip(c.name, 60)} ${verb}`,
      compose(`${clip(c.name, 80)} (${c.sku}): ${nf.format(c.before)} → ${nf.format(c.after)} (${signed(c.after - c.before)}) oleh ${actor.name}.`, [
        ["Produk", clip(c.name, 80)], ["SKU", c.sku], ["Stok sebelum", nf.format(c.before)], ["Stok sekarang", nf.format(c.after)],
        ["Perubahan", signed(c.after - c.before)], ["Dilakukan oleh", actor.name], ...(c.reason ? [["Keterangan", clip(c.reason, 80)] as [string, string]] : []),
      ]),
    );
  }
  const up = real.filter((c) => c.after > c.before).length;
  const down = real.length - up;
  const rows: [string, string][] = [["Dilakukan oleh", actor.name], ["Produk berubah", nf.format(real.length)]];
  for (const c of real.slice(0, 5)) rows.push([clip(c.sku, 30), `${clip(c.name, 36)} · ${nf.format(c.before)} → ${nf.format(c.after)} (${signed(c.after - c.before)})`]);
  if (real.length > 5) rows.push(["Lainnya", `${nf.format(real.length - 5)} produk lagi — lihat di Riwayat`]);
  return deliver(
    list, "STOCK_CHANGE",
    `${nf.format(real.length)} produk berubah stoknya`,
    compose(`${actor.name}: ${up ? `${nf.format(up)} bertambah` : ""}${up && down ? ", " : ""}${down ? `${nf.format(down)} berkurang` : ""}.`, rows),
  );
}

export const actorOf = (u: { id: string; name: string | null; email: string }): StockActor => ({ id: u.id, name: (u.name && u.name.trim()) || u.email.split("@")[0] });

export type InboxItem = { id: string; type: NotificationType; title: string; body: string; createdAt: string; read: boolean };
