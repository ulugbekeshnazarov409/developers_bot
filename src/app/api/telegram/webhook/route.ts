import { timingSafeEqual } from "node:crypto";
import { handleCallback, handleInline, handleMessage, type CallbackQuery, type InlineQuery, type TgMessage } from "@/lib/server/bot/router";

type Update = { message?: TgMessage; callback_query?: CallbackQuery; inline_query?: InlineQuery };

const safeEqual = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** Telegram → us. Verified with the secret token set by `npm run bot:setup`. UI lives in lib/server/bot/*. */
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || !safeEqual(req.headers.get("x-telegram-bot-api-secret-token") ?? "", secret)) return new Response("forbidden", { status: 403 });
  const update = (await req.json().catch(() => null)) as Update | null;
  if (!update) return Response.json({ ok: true });
  try {
    if (update.message) await handleMessage(update.message);
    else if (update.callback_query) await handleCallback(update.callback_query);
    else if (update.inline_query) await handleInline(update.inline_query);
  } catch (e) { console.error("[webhook]", e); }
  return Response.json({ ok: true }); // always 200 so Telegram doesn't retry-storm
}
