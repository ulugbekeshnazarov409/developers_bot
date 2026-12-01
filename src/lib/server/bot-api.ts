/** Thin Telegram Bot API client (server only). */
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
