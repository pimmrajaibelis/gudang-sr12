/**
 * Replace this placeholder with your real Auth.js/session implementation.
 * Never accept userId from the request body as proof of identity.
 */
import { headers } from "next/headers";

export async function requireUserId(): Promise<string> {
  const h = await headers();
  const userId = h.get("x-demo-authenticated-user-id");

  if (process.env.NODE_ENV === "production") {
    throw new Error("Implement Auth.js session verification before production use.");
  }

  if (!userId) throw new Error("Unauthenticated");
  return userId;
}
