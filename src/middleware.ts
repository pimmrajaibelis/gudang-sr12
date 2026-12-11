import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySession } from "./lib/session";

const PUBLIC_PAGES = ["/login"];
// Endpoint QR yang dipakai layar login (belum punya sesi). info/approve sengaja TIDAK publik: HP harus sudah masuk.
const PUBLIC_API = ["/api/auth/login", "/api/auth/qr/start", "/api/auth/qr/status", "/api/auth/qr/consume"];
// Route ini punya autentikasi sendiri (Bearer secret) dan dipanggil oleh worker/cron.
const SECRET_API_PREFIX = ["/api/internal/"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  // Tolak permintaan tulis lintas-origin (perlindungan CSRF tambahan di atas SameSite=Lax).
  if (isApi && !["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== request.headers.get("host")) {
      return NextResponse.json({ ok: false, message: "Origin tidak diizinkan." }, { status: 403 });
    }
  }

  if (SECRET_API_PREFIX.some((p) => pathname.startsWith(p))) return NextResponse.next();

  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (PUBLIC_PAGES.includes(pathname)) {
    if (session) return NextResponse.redirect(new URL("/", request.url));
    return NextResponse.next();
  }
  if (PUBLIC_API.includes(pathname)) return NextResponse.next();

  if (!session) {
    if (isApi) return NextResponse.json({ ok: false, message: "Belum masuk." }, { status: 401 });
    const url = new URL("/login", request.url);
    // Ingat tujuan (mis. /qr?t=... saat HP memindai QR) agar kembali ke sana setelah masuk.
    if (pathname !== "/") url.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Lewati aset statis, PWA, dan file Next.js internal.
  matcher: ["/((?!_next/|favicon.ico|sw.js|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|svg|webp|ico|css|js|map|woff2?)$).*)"],
};
