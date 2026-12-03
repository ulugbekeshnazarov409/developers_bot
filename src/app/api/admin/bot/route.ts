import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/server/auth";
import { appUrl, registerWebhook, tgCall } from "@/lib/server/bot-api";
import { HttpError, route } from "@/lib/server/http";
import type { BotStatus } from "@/lib/types";

type WebhookInfo = { url: string; pending_update_count: number; last_error_date?: number; last_error_message?: string; allowed_updates?: string[] };

async function admin(req: Request) {
  const me = await requireUser(req);
  if (!isAdmin(me)) throw new HttpError(403, "forbidden");
}

async function status(): Promise<BotStatus> {
  const [me, info, unreachable] = await Promise.all([
    tgCall<{ username: string }>("getMe", {}),
    tgCall<WebhookInfo>("getWebhookInfo", {}),
    db.user.count({ where: { botBlocked: true } }),
  ]);
  const expected = `${appUrl().replace(/\/$/, "")}/api/telegram/webhook`;
  return {
    token: !!process.env.TELEGRAM_BOT_TOKEN, username: me?.username ?? null,
    webhook: info?.url || null, expected, matches: !!info?.url && info.url === expected,
    pending: info?.pending_update_count ?? 0,
    lastError: info?.last_error_message ? { message: info.last_error_message, at: (info.last_error_date ?? 0) * 1000 } : null,
    paymentsEnabled: !!info?.allowed_updates?.includes("pre_checkout_query"),
    unreachable,
  };
}

/** Bot health for admins: is the webhook registered at this deployment, and is Telegram reporting errors? */
export const GET = route(async (req) => { await admin(req); return status(); });

/** Re-registers the webhook + menu button for this deployment (fixes "the bot doesn't react"). */
export const POST = route(async (req) => {
  await admin(req);
  const r = await registerWebhook();
  if (!r.ok) throw new HttpError(502, r.description ?? "setWebhook failed");
  return status();
});
