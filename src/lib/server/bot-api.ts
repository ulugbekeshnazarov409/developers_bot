/** Thin Telegram Bot API client (server only). No app imports: scripts/telegram-setup.mts reuses it. */
import { createHmac } from "node:crypto";

/**
 * Secret Telegram echoes in `x-telegram-bot-api-secret-token`. Uses TELEGRAM_WEBHOOK_SECRET when set,
 * otherwise derives a stable one from the bot token, so no extra env var is needed for the webhook to work.
 */
export const webhookSecret = () => {
  if (process.env.TELEGRAM_WEBHOOK_SECRET) return process.env.TELEGRAM_WEBHOOK_SECRET;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  return token ? createHmac("sha256", token).update("devbot-webhook").digest("hex") : "";
};

export async function tgCall<T = unknown>(method: string, payload: Record<string, unknown>): Promise<T | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(`${process.env.TELEGRAM_API_BASE || "https://api.telegram.org"}/bot${token}/${method}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(5000),
    });
    const json = (await res.json()) as { ok: boolean; result: T; description?: string };
    if (!json.ok) console.error("[bot]", method, json.description);
    return json.ok ? json.result : null;
  } catch (e) { console.error("[bot]", method, e); return null; }
}

/** Like tgCall but exposes the HTTP status (needed to detect "bot was blocked by the user" = 403). */
export async function tgCallStatus(method: string, payload: Record<string, unknown>): Promise<{ ok: boolean; status: number }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, status: 0 };
  try {
    const res = await fetch(`${process.env.TELEGRAM_API_BASE || "https://api.telegram.org"}/bot${token}/${method}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(5000),
    });
    return { ok: res.ok, status: res.status };
  } catch (e) { console.error("[bot]", method, e); return { ok: false, status: 0 }; }
}

export const botUsername = () => process.env.NEXT_PUBLIC_BOT_USERNAME || "devcommunity_bot";
export const appUrl = () => process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");

export const COMMANDS = ["menu", "feed", "app", "channels", "events", "nearby", "profile", "notifications", "settings", "phone", "location", "help"] as const;

/** Multipart upload (photo/video) used to park a web-picked file in Telegram and get its file_id back. */
export async function tgUpload<T = unknown>(method: string, fields: Record<string, string>, file: { field: string; blob: Blob; name: string }, timeoutMs = 25000): Promise<T | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  form.set(file.field, file.blob, file.name);
  try {
    const res = await fetch(`${process.env.TELEGRAM_API_BASE || "https://api.telegram.org"}/bot${token}/${method}`, { method: "POST", body: form, signal: AbortSignal.timeout(timeoutMs) });
    const json = (await res.json()) as { ok: boolean; result: T; description?: string };
    if (!json.ok) console.error("[bot]", method, json.description);
    return json.ok ? json.result : null;
  } catch (e) { console.error("[bot]", method, e); return null; }
}
