export type MarketplaceName = "shopee" | "tiktok";

/**
 * Server-only configuration. Never import this module from a Client Component.
 * Empty credentials intentionally mean "integration disabled", not app failure.
 */
export function getMarketplaceConfig() {
  const shopeeEnabled =
    process.env.SHOPEE_ENABLED === "true" &&
    Boolean(
      process.env.SHOPEE_PARTNER_ID &&
      process.env.SHOPEE_PARTNER_KEY &&
      process.env.SHOPEE_SHOP_ID &&
      process.env.SHOPEE_ACCESS_TOKEN
    );

  const tiktokEnabled =
    process.env.TIKTOK_SHOP_ENABLED === "true" &&
    Boolean(
      process.env.TIKTOK_APP_KEY &&
      process.env.TIKTOK_APP_SECRET &&
      process.env.TIKTOK_SHOP_ID &&
      process.env.TIKTOK_ACCESS_TOKEN
    );

  return {
    shopee: {
      enabled: shopeeEnabled,
      configured: Boolean(
        process.env.SHOPEE_PARTNER_ID &&
        process.env.SHOPEE_PARTNER_KEY &&
        process.env.SHOPEE_SHOP_ID
      ),
    },
    tiktok: {
      enabled: tiktokEnabled,
      configured: Boolean(
        process.env.TIKTOK_APP_KEY &&
        process.env.TIKTOK_APP_SECRET &&
        process.env.TIKTOK_SHOP_ID
      ),
    },
  };
}
