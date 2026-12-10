import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";

const KEYLEN = 64;
const N = 16384;

function scrypt(password: string, salt: Buffer, keylen: number, n: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCb(password, salt, keylen, { N: n, r: 8, p: 1 }, (err, key) => (err ? reject(err) : resolve(key as Buffer)));
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, KEYLEN, N);
  return `scrypt$${N}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  // Selalu jalankan hash agar waktu respons tidak membocorkan apakah akun ada.
  const parts = (stored ?? "").split("$");
  const valid = parts.length === 4 && parts[0] === "scrypt";
  const n = valid ? Number(parts[1]) : N;
  const salt = valid ? Buffer.from(parts[2], "base64") : Buffer.alloc(16);
  const expected = valid ? Buffer.from(parts[3], "base64") : Buffer.alloc(KEYLEN);
  const actual = await scrypt(password, salt, expected.length || KEYLEN, n);
  return valid && actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function passwordIssue(password: string): string | null {
  if (password.length < 8) return "Password minimal 8 karakter.";
  if (password.length > 100) return "Password maksimal 100 karakter.";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Password harus mengandung huruf dan angka.";
  return null;
}
