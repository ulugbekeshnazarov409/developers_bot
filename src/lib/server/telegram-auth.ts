import { createHmac, timingSafeEqual } from "node:crypto";

/** Telegram keeps Mini Apps alive in the background for days; a 24h window made every write fail with 401 after that. */
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const CLOCK_SKEW_SECONDS = 300;

export type TgInitUser = { id: number; first_name: string; last_name?: string; username?: string; language_code?: string; photo_url?: string; is_premium?: boolean };

/** Validates Telegram WebApp initData (HMAC-SHA256). Returns the user or null. */
export function validateInitData(initData: string, botToken: string): TgInitUser | null {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  params.delete("hash");
  if (!hash) return null;

  const dataCheckString = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = Buffer.from(createHmac("sha256", secret).update(dataCheckString).digest("hex"));
  const given = Buffer.from(hash);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  const age = Date.now() / 1000 - Number(params.get("auth_date") ?? 0);
  if (!(age >= -CLOCK_SKEW_SECONDS && age < MAX_AGE_SECONDS)) return null;

  try {
    return JSON.parse(params.get("user") ?? "null") as TgInitUser | null;
  } catch {
    return null;
  }
}
