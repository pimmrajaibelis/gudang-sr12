
import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySession } from "./lib/session";

const PUBLIC_PAGES = ["/login"];

const PUBLIC_API = [
  "/api/auth/login",
  "/api/auth/qr/start",
  "/api/auth/qr/status",
  "/api/auth/qr/consume",
];

const SECRET_API_PREFIX = ["/api/internal/"];

const PUBLIC_ASSETS = [
  "/manifest.json",
  "/icons/logoku.png",
  "/icons/logoku512.png",
  "/.well-known/assetlinks.json",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  if (PUBLIC_ASSETS.includes(pathname)) {
    return NextResponse.next();
  }

  if (isApi && !["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    const origin = request.headers.get("origin");

    if (origin && new URL(origin).host !== request.headers.get("host")) {
      return NextResponse.json(
        { ok: false, message: "Origin tidak diizinkan." },
        { status: 403 }
      );
    }
  }

  if (SECRET_API_PREFIX.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const session = await verifySession(
    request.cookies.get(SESSION_COOKIE)?.value
  );

  if (PUBLIC_PAGES.includes(pathname)) {
    if (session) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    return NextResponse.next();
  }

  if (PUBLIC_API.includes(pathname)) {
    return NextResponse.next();
  }

  if (!session) {
    if (isApi) {
      return NextResponse.json(
        { ok: false, message: "Belum masuk." },
        { status: 401 }
      );
    }

    const url = new URL("/login", request.url);

    if (pathname !== "/") {
      url.searchParams.set("next", pathname + request.nextUrl.search);
    }

    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/|favicon.ico|sw.js|manifest.webmanifest|manifest.json|icons/|.*\\.(?:png|jpg|jpeg|svg|webp|ico|css|js|map|woff2?)$).*)",
  ],
};

