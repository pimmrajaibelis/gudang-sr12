/**
 * Login dengan QR (mirip "WhatsApp Web"):
 *  1. Layar login membuat permintaan -> menerima `token` (masuk ke QR) dan `secret` (disimpan di layar itu saja).
 *  2. HP memindai QR -> membuka /qr?t=<token> -> pengguna yang sudah masuk di HP menekan "Izinkan".
 *  3. Layar login (yang memegang `secret`) menukar permintaan yang disetujui itu menjadi sesi.
 * Aman karena: kedaluwarsa 2 menit, sekali pakai, `secret` tidak ada di QR, dan HP harus menyetujui secara sadar
 * setelah melihat perangkat yang meminta.
 */
import { createHash, randomBytes, timingSafeEqual } from "crypto";
import os from "os";
import QRCode from "qrcode";
import { prisma } from "./prisma";

export const QR_TTL_MS = 2 * 60 * 1000; // masa berlaku QR
export const QR_CONSUME_MS = 60 * 1000; // waktu bagi layar login untuk menukar setelah disetujui
export type QrStatus = "pending" | "scanned" | "approved" | "denied" | "consumed" | "expired";
export const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;

export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
export const newToken = (bytes = 24) => randomBytes(bytes).toString("base64url");
export function safeEqual(a: string, b: string) {
  const A = Buffer.from(a), B = Buffer.from(b);
  return A.length === B.length && timingSafeEqual(A, B);
}

export function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "lokal";
}

/** Ringkasan perangkat dari user-agent, mis. "Chrome di Windows". */
export function describeAgent(ua: string | null | undefined): string {
  if (!ua) return "Perangkat tidak dikenal";
  const os = /Windows/i.test(ua) ? "Windows" : /Android/i.test(ua) ? "Android" : /iPhone|iPad|iPod/i.test(ua) ? "iOS" : /Mac OS X|Macintosh/i.test(ua) ? "macOS" : /CrOS/i.test(ua) ? "ChromeOS" : /Linux/i.test(ua) ? "Linux" : "perangkat lain";
  const br = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\/|CriOS\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  return `${br} di ${os}`;
}

function lanIPv4(): string | null {
  for (const list of Object.values(os.networkInterfaces())) {
    for (const i of list ?? []) {
      if (i.family === "IPv4" && !i.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)) return i.address;
    }
  }
  return null;
}

/**
 * Alamat dasar yang dimasukkan ke QR. Urutan: QR_BASE_URL (env) -> alamat yang dipakai browser.
 * Jika browser memakai localhost, HP tidak bisa membukanya, jadi diganti IP jaringan lokal bila ada.
 */
export function qrBase(request: Request): { base: string; host: string; reachable: boolean; note?: string } {
  const env = process.env.QR_BASE_URL?.trim();
  if (env) { const base = env.replace(/\/+$/, ""); return { base, host: new URL(base).host, reachable: true }; }
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "localhost:3000";
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0] ?? new URL(request.url).protocol.replace(":", "");
  const [name, port] = host.split(":");
  if (/^(localhost|127\.0\.0\.1|\[?::1\]?)$/.test(name)) {
    const ip = lanIPv4();
    if (ip) { const h = port ? `${ip}:${port}` : ip; return { base: `${proto}://${h}`, host: h, reachable: true, note: "Alamat localhost diganti IP jaringan agar HP bisa membuka." }; }
    return { base: `${proto}://${host}`, host, reachable: false, note: "Server hanya dikenali sebagai localhost. Isi QR_BASE_URL di .env dengan alamat yang bisa dibuka HP (mis. http://192.168.1.10:3000)." };
  }
  return { base: `${proto}://${host}`, host, reachable: true };
}

/** Matriks QR -> satu path SVG (kotak hitam), digambar di klien tanpa library. */
export function qrPath(text: string): { size: number; path: string } {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  let path = "";
  for (let y = 0; y < size; y++) {
    let x = 0;
    while (x < size) {
      if (!qr.modules.get(y, x)) { x++; continue; }
      let len = 1;
      while (x + len < size && qr.modules.get(y, x + len)) len++;
      path += `M${x} ${y}h${len}v1h-${len}z`;
      x += len;
    }
  }
  return { size, path };
}

type Row = { status: string; expiresAt: Date };
export function effectiveStatus(row: Row, now = new Date()): QrStatus {
  if (row.status === "consumed" || row.status === "denied") return row.status;
  if (row.expiresAt.getTime() < now.getTime()) return "expired";
  return row.status as QrStatus;
}

/** Baris permintaan untuk layar login: hanya cocok jika `secret` benar. */
export async function loadForDesktop(token: string, secret: string) {
  if (!TOKEN_RE.test(token) || secret.length < 16 || secret.length > 128) return null;
  const row = await prisma.qrLogin.findUnique({ where: { token } });
  if (!row || !safeEqual(row.secretHash, sha256(secret))) return null;
  return row;
}
