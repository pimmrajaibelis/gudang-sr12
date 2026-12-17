import { NextResponse } from "next/server";
import { getMarketplaceConfig } from "@/lib/marketplaces/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = getMarketplaceConfig();

  return NextResponse.json({
    ok: true,
    mode: config.shopee.enabled || config.tiktok.enabled ? "integrations-configured" : "standalone",
    integrations: {
      shopee: config.shopee,
      tiktok: config.tiktok,
    },
    message:
      config.shopee.enabled || config.tiktok.enabled
        ? "Konfigurasi marketplace tersedia. Adapter API resmi tetap harus diaktifkan dan diuji."
        : "GudangSync berjalan mandiri. API marketplace belum diaktifkan.",
  });
}
