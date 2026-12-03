import { timingSafeEqual } from "node:crypto";
import { appUrl, registerWebhook, tgCall, webhookSecret } from "@/lib/server/bot-api";
import { answerPreCheckout, recordTip, type PreCheckoutQuery, type SuccessfulPayment } from "@/lib/server/tips";
import { handleCallback, handleInline, handleMessage, type CallbackQuery, type InlineQuery, type TgMessage } from "@/lib/server/bot/router";

type Update = { message?: TgMessage & { successful_payment?: SuccessfulPayment }; callback_query?: CallbackQuery; inline_query?: InlineQuery; pre_checkout_query?: PreCheckoutQuery };

const safeEqual = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** Telegram → us. Verified with the secret token registered by scripts/telegram-setup.mts (runs automatically on production deploys). UI lives in lib/server/bot/*. */
export async function POST(req: Request) {
  const secret = webhookSecret();
  if (!secret || !safeEqual(req.headers.get("x-telegram-bot-api-secret-token") ?? "", secret)) return new Response("forbidden", { status: 403 });
  const update = (await req.json().catch(() => null)) as Update | null;
  if (!update) return Response.json({ ok: true });
  try {
    if (update.pre_checkout_query) await answerPreCheckout(update.pre_checkout_query);
    else if (update.message?.successful_payment) await recordTip(update.message.successful_payment);
    else if (update.message) await handleMessage(update.message);
    else if (update.callback_query) await handleCallback(update.callback_query);
    else if (update.inline_query) await handleInline(update.inline_query);
  } catch (e) { console.error("[webhook]", e); }
  return Response.json({ ok: true }); // always 200 so Telegram doesn't retry-storm
}

type WebhookInfo = { url: string; pending_update_count: number; last_error_date?: number; last_error_message?: string };

/**
 * Public health check — open https://<your-domain>/api/telegram/webhook in a browser.
 * Shows (no secrets) whether the bot token is set and where Telegram currently delivers updates.
 * Self-heal: when this is the production deployment and Telegram points somewhere else (an old
 * domain, a preview URL) or the last delivery failed, the webhook is re-registered right here.
 */
export async function GET(req: Request) {
  if (!process.env.TELEGRAM_BOT_TOKEN) return Response.json({ ok: false, problem: "TELEGRAM_BOT_TOKEN is not set in this deployment" });
  const host = new URL(req.url).host;
  const prodHost = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "";
  const expected = `${appUrl().replace(/\/$/, "")}/api/telegram/webhook`;
  const read = () => tgCall<WebhookInfo>("getWebhookInfo", {});
  let info = await read();
  const me = await tgCall<{ username: string }>("getMe", {});
  if (!me) return Response.json({ ok: false, problem: "Telegram rejected the bot token (getMe failed) — check TELEGRAM_BOT_TOKEN" });
  const wrong = !info?.url || info.url !== expected;
  const failing = !!info?.last_error_message && Date.now() / 1000 - (info.last_error_date ?? 0) < 3600;
  let healed: string | null = null;
  if ((wrong || failing) && process.env.VERCEL_ENV === "production" && (!prodHost || host === prodHost || expected.includes(host))) {
    const r = await registerWebhook();
    healed = r.ok ? "webhook re-registered" : r.description ?? "setWebhook failed";
    info = await read();
  }
  return Response.json({
    ok: !!info?.url && info.url === expected && !healed?.includes("fail"),
    bot: `@${me.username}`,
    webhook: info?.url || null,
    expected,
    appUrlSource: process.env.APP_URL ? "APP_URL" : process.env.NEXT_PUBLIC_APP_URL ? "NEXT_PUBLIC_APP_URL" : "VERCEL_PROJECT_PRODUCTION_URL",
    pending: info?.pending_update_count ?? 0,
    lastError: info?.last_error_message ? { message: info.last_error_message, at: new Date((info.last_error_date ?? 0) * 1000).toISOString() } : null,
    healed,
    deployment: { env: process.env.VERCEL_ENV ?? null, host, commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null },
  }, { headers: { "cache-control": "no-store" } });
}
