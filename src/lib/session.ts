/**
 * Sesi login berbasis cookie bertanda tangan (HMAC-SHA256, Web Crypto).
 * Kompatibel dengan middleware (Edge) dan route handler (Node).
 */
import { isRole, type Role } from "./permissions";

export const SESSION_COOKIE = "gs_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 jam
export const SESSION_TTL_REMEMBER_SECONDS = 60 * 60 * 24 * 14; // 14 hari ("ingat saya")

export type SessionPayload = { uid: string; role: Role; exp: number };

const enc = new TextEncoder();

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET wajib diisi (minimal 32 karakter) pada mode produksi.");
  }
  return "dev-only-secret-ganti-dengan-SESSION_SECRET-di-env-local-0000";
}

function toB64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64Url(text: string): Uint8Array {
  const pad = text.length % 4 === 0 ? "" : "=".repeat(4 - (text.length % 4));
  const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/") + pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function hmacKey(usage: "sign" | "verify") {
  return crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, [usage]);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  const body = toB64Url(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey("sign"), enc.encode(body));
  return `${body}.${toB64Url(new Uint8Array(sig))}`;
}

export async function verifySession(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey("verify"), fromB64Url(sig) as BufferSource, enc.encode(body));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64Url(body))) as Partial<SessionPayload>;
    if (typeof data.uid !== "string" || !isRole(data.role) || typeof data.exp !== "number") return null;
    if (data.exp * 1000 < Date.now()) return null;
    return { uid: data.uid, role: data.role, exp: data.exp };
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAgeSeconds?: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(maxAgeSeconds ? { maxAge: maxAgeSeconds } : {}),
  };
}
