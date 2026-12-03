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
export async function tgCallStatus(method: string, payload: Record<string, unknown>): Promise<{ ok: boolean; status: number; description?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, status: 0 };
  try {
    const res = await fetch(`${process.env.TELEGRAM_API_BASE || "https://api.telegram.org"}/bot${token}/${method}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(5000),
    });
    const j = (await res.json().catch(() => ({}))) as { description?: string };
    if (!res.ok) console.warn("[bot]", method, res.status, j.description);
    return { ok: res.ok, status: res.status, description: j.description };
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

/**
 * The user's chat is unreachable: they never pressed Start, blocked the bot, or deleted the chat.
 * (Telegram answers 403 for the first two and 400 "chat not found" for the last.)
 */
export const unreachable = (r: { status: number; description?: string }) => r.status === 403 || (r.status === 400 && /chat not found/i.test(r.description ?? ""));

/** Registers the webhook exactly like scripts/telegram-setup.mts (used by the admin "reconnect" action). */
export async function registerWebhook() {
  const app = appUrl().replace(/\/$/, "");
  if (!app) return { ok: false, description: "APP_URL is not configured" };
  const r = await tgCall<boolean>("setWebhook", { url: `${app}/api/telegram/webhook`, secret_token: webhookSecret(), allowed_updates: ["message", "callback_query", "inline_query", "pre_checkout_query"], drop_pending_updates: false });
  await tgCall("setChatMenuButton", { menu_button: { type: "web_app", text: "Open", web_app: { url: app } } });
  return { ok: !!r, description: r ? undefined : "setWebhook failed (check TELEGRAM_BOT_TOKEN)" };
}
