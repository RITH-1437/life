import { createNeonAuth } from "@neon/auth/next/server";

const baseUrl = process.env.NEON_AUTH_BASE_URL;
const secret = process.env.NEON_AUTH_COOKIE_SECRET;

if (!baseUrl || !secret) {
  throw new Error("Set NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET in .env.local.");
}

export const auth = createNeonAuth({ baseUrl, cookies: { secret } });
