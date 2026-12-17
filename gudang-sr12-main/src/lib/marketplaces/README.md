# Marketplace connector preparation

This directory is the server-side home for future Shopee Open Platform and
TikTok Shop Partner API adapters.

- `config.ts` reads optional credentials from server environment variables.
- Empty credentials or `*_ENABLED=false` leave the app in standalone mode.
- Do not import these modules into Client Components.
- Do not put partner keys, app secrets, access tokens, or refresh tokens in
  `NEXT_PUBLIC_*` variables or browser localStorage.

The official API adapters, signature generation, token refresh, webhook
verification, and stock-update worker must be implemented against the
approved API versions and permissions after marketplace developer access
is granted. This starter intentionally does not pretend that API sync is
active before those steps are completed.
