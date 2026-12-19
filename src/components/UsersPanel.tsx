"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { PERMISSIONS, ROLE_META, can, type Permission, type Role } from "../lib/permissions";

type UserRow = { id: string; name: string | null; email: string; role: Role; active: boolean; lastLoginAt: string | null };

const PERM_LABEL: Record<Permission, string> = {
  "product:write": "Tambah & edit produk",
  "product:delete": "Hapus produk",
  "data:import": "Impor Excel / CSV",
  "data:export": "Ekspor Excel / CSV",
  "outgoing:create": "Keluarkan barang",
  "incoming:create": "Barang masuk",
  "settings:threshold": "Ubah batas stok",
  "sync:manage": "Sinkronisasi API",
  "users:manage": "Kelola pengguna",
  "finance:view": "Lihat keuangan",
  "finance:write": "Catat & koreksi keuangan",
  "pos:sell": "Kasir: transaksi POS & struk",
  "pos:void": "Kasir: diskon, batal & retur",
  "history:view": "Lihat riwayat stok",
  
};

const lastSeen = (v: string | null) => (v ? new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(v)) : "Belum pernah masuk");

export default function UsersPanel({ onToast }: { onToast: (m: string) => void }) {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "STAFF" as "ADMIN" | "STAFF" | "CASHIER", password: "" });

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      const data = (await res.json()) as { ok?: boolean; users?: UserRow[]; message?: string };
      if (!res.ok || !data.users) throw new Error(data.message || "Gagal memuat pengguna.");
      setUsers(data.users);
    } catch (e) { onToast(e instanceof Error ? e.message : "Gagal memuat pengguna."); }
    finally { setLoading(false); }
  }, [onToast]);
  useEffect(() => { void load(); }, [load]);

  async function call(url: string, method: string, body: unknown, ok: string) {
    setBusy(true);
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) throw new Error(data.message || "Permintaan gagal.");
      onToast(ok);
      await load();
      return true;
    } catch (e) { onToast(e instanceof Error ? e.message : "Permintaan gagal."); return false; }
    finally { setBusy(false); }
  }

  async function add(e: FormEvent) {
    e.preventDefault();
    if (await call("/api/users", "POST", form, "Pengguna ditambahkan.")) setForm({ name: "", email: "", role: "STAFF", password: "" });
  }
  function resetPassword(u: UserRow) {
    const pw = window.prompt(`Password baru untuk ${u.name || u.email} (min. 8 karakter, huruf + angka):`);
    if (pw) void call(`/api/users/${u.id}`, "PATCH", { password: pw }, "Password diganti.");
  }

  return <>
    <section className="card settings-card">
      <div className="card-heading"><div><h2>Tambah pengguna</h2><p>Owner dibuat lewat seed. Di sini hanya bisa menambah Admin atau Staf.</p></div></div>
      <form className="up-form" onSubmit={add}>
        <label>Nama<input required maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nama lengkap" /></label>
        <label>Email<input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nama@toko.com" autoComplete="off" /></label>
        <label>Role<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as "ADMIN" | "STAFF" | "CASHIER" })}><option value="STAFF">{ROLE_META.STAFF.label}</option><option value="CASHIER">{ROLE_META.CASHIER.label}</option><option value="ADMIN">{ROLE_META.ADMIN.label}</option></select></label>
        <label>Password awal<input required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min. 8, huruf + angka" autoComplete="new-password" /></label>
        <button className="primary-btn" type="submit" disabled={busy}>＋ Tambah</button>
      </form>
    </section>

    <section className="card settings-card">
      <div className="card-heading"><div><h2>Daftar pengguna</h2><p>{users.length} akun terdaftar</p></div></div>
      {loading ? <p>Memuat…</p> : <div className="up-list">{users.map((u) => {
        const locked = u.role === "OWNER";
        return <div key={u.id} className={`up-row ${u.active ? "" : "off"}`}>
          <div className="up-who"><strong>{u.name || "(tanpa nama)"}</strong><span>{u.email}</span><small>Terakhir masuk: {lastSeen(u.lastLoginAt)}</small></div>
          {locked ? <span className="role-pill role-owner">Owner</span>
            : <select value={u.role} disabled={busy} onChange={(e) => void call(`/api/users/${u.id}`, "PATCH", { role: e.target.value }, "Role diperbarui.")} aria-label={`Role ${u.email}`}><option value="STAFF">{ROLE_META.STAFF.label}</option><option value="CASHIER">{ROLE_META.CASHIER.label}</option><option value="ADMIN">{ROLE_META.ADMIN.label}</option></select>}
          {locked ? <span /> : <span className={`status-badge ${u.active ? "local" : "offline"}`}><i />{u.active ? "Aktif" : "Nonaktif"}</span>}
          {locked ? <span /> : <div className="up-actions">
            <button className="secondary-btn" disabled={busy} onClick={() => resetPassword(u)}>Reset password</button>
            <button className={u.active ? "danger-btn" : "secondary-btn"} disabled={busy} onClick={() => void call(`/api/users/${u.id}`, "PATCH", { active: !u.active }, u.active ? "Akun dinonaktifkan." : "Akun diaktifkan.")}>{u.active ? "Nonaktifkan" : "Aktifkan"}</button>
          </div>}
        </div>;
      })}</div>}
    </section>

    <section className="card settings-card">
      <div className="card-heading"><div><h2>Perbedaan hak akses</h2><p>Ringkasan apa yang bisa dilakukan tiap role.</p></div></div>
      <div className="table-scroll"><table className="perm-table"><thead><tr><th>Fitur</th><th>Owner</th><th>Admin</th><th>Staf</th><th>Kasir</th></tr></thead><tbody>
        {PERMISSIONS.map((p) => <tr key={p}><td>{PERM_LABEL[p]}</td>{(["OWNER", "ADMIN", "STAFF", "CASHIER"] as Role[]).map((r) => <td key={r} className={can(r, p) ? "perm-yes" : "perm-no"}>{can(r, p) ? "✓" : "—"}</td>)}</tr>)}
      </tbody></table></div>
    </section>
  </>;
}
