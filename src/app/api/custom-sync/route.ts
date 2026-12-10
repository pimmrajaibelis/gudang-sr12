import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authErrorResponse, requirePermission } from "@/lib/auth";

const productSchema = z.object({
  id: z.string().optional(),
  sku: z.string().min(1),
  name: z.string().min(1),
  category: z.string().optional().default("Umum"),
  stock: z.coerce.number().int().min(0),
  reserved: z.coerce.number().int().min(0).optional().default(0),
  price: z.coerce.number().min(0).optional().default(0),
  location: z.string().optional().default("Gudang utama"),
  updatedAt: z.string().optional(),
});

const requestSchema = z.object({
  config: z.object({
    baseUrl: z.string().url(),
    productsPath: z.string().startsWith("/").max(300),
    apiKey: z.string().max(4000).optional().default(""),
    authHeader: z.string().regex(/^[A-Za-z0-9-]{1,80}$/).optional().default("Authorization"),
    authPrefix: z.string().max(100).optional().default("Bearer "),
  }),
  action: z.enum(["test", "pull", "push"]),
  products: z.array(productSchema).max(10000).optional().default([]),
});

function safeEndpoint(baseUrl: string, path: string) {
  const base = new URL(baseUrl);
  const endpoint = new URL(path, `${base.origin}/`);
  if (endpoint.origin !== base.origin) throw new Error("Endpoint harus berada pada domain dasar API yang sama.");
  if (process.env.NODE_ENV === "production" && endpoint.protocol !== "https:") throw new Error("URL API harus menggunakan HTTPS pada mode produksi.");
  const host = endpoint.hostname.toLowerCase();
  if (["localhost", "127.0.0.1", "0.0.0.0", "::1"].includes(host) && process.env.ALLOW_LOCAL_CUSTOM_API !== "true") {
    throw new Error("API localhost diblokir secara default. Aktifkan ALLOW_LOCAL_CUSTOM_API=true hanya untuk pengembangan tepercaya.");
  }
  return endpoint;
}

export async function POST(request: NextRequest) {
  try {
    await requirePermission("sync:manage");
    const parsed = requestSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ ok: false, message: "Konfigurasi atau format permintaan tidak valid." }, { status: 400 });
    const { config, action, products } = parsed.data;
    const endpoint = safeEndpoint(config.baseUrl, config.productsPath);
    const headers = new Headers({ Accept: "application/json" });
    if (config.apiKey) headers.set(config.authHeader, `${config.authPrefix}${config.apiKey}`);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const requestHeaders = new Headers(headers);
      if (action === "push") requestHeaders.set("Content-Type", "application/json");
      const response = await fetch(endpoint, {
        method: action === "push" ? "POST" : "GET",
        headers: requestHeaders,
        body: action === "push" ? JSON.stringify({ products }) : undefined,
        signal: controller.signal,
        cache: "no-store",
        redirect: "error",
      });
      const raw = await response.text();
      if (!response.ok) return NextResponse.json({ ok: false, message: `API tujuan membalas HTTP ${response.status}. Periksa endpoint dan autentikasi.` }, { status: 502 });
      if (action === "push") return NextResponse.json({ ok: true, count: products.length, message: "API menerima permintaan pengiriman produk." });
      let data: unknown = null;
      try { data = raw ? JSON.parse(raw) : null; } catch { return NextResponse.json({ ok: false, message: "Respons API bukan JSON yang valid." }, { status: 502 }); }
      if (action === "test") return NextResponse.json({ ok: true, message: "Endpoint berhasil dihubungi dan mengembalikan HTTP sukses." });
      const candidate = Array.isArray(data) ? data : data && typeof data === "object" && "products" in data ? (data as { products: unknown }).products : null;
      const validated = z.array(productSchema).safeParse(candidate);
      if (!validated.success) return NextResponse.json({ ok: false, message: "Respons GET harus berupa array produk atau objek { products: [...] } dengan SKU, nama, dan stok." }, { status: 502 });
      return NextResponse.json({ ok: true, count: validated.data.length, products: validated.data, message: "Data produk berhasil dibaca." });
    } finally { clearTimeout(timeout); }
  } catch (error) {
    const denied = authErrorResponse(error);
    if (denied) return denied;
    const message = error instanceof Error && error.name === "AbortError" ? "API tidak merespons dalam 15 detik." : error instanceof Error ? error.message : "Gagal memproses sinkronisasi API.";
    return NextResponse.json({ ok: false, message }, { status: 400 });
  }
}
