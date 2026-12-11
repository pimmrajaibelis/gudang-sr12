/**
 * Minimal polling worker for notification delivery.
 * Run as a persistent process: npm run worker
 * In production, use a queue with atomic claiming/locking and exponential backoff.
 */
export {}; // jadikan file ini modul (top-level await)

const appUrl = process.env.APP_URL;
const secret = process.env.CRON_SECRET;

if (!appUrl || !secret) {
  throw new Error("APP_URL dan CRON_SECRET wajib diatur.");
}

async function run() {
  try {
    const response = await fetch(new URL("/api/internal/worker", appUrl), {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}` }
    });
    if (!response.ok) {
      const body = await response.text();
      console.error("Worker request failed:", response.status, body);
      return;
    }
    console.log("Worker:", await response.json());
  } catch (error) {
    console.error("Worker error:", error);
  }
}

console.log("GudangSync notification worker started.");
await run();
setInterval(() => { void run(); }, 10_000);
