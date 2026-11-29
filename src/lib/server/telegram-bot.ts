import { db } from "@/lib/db";
import { translate, type Key } from "@/i18n/translate";
import type { NotificationType } from "@/lib/types";

const TEXT: Record<NotificationType, Key> = { like: "notif.like", comment: "notif.comment", follow: "notif.follow", solved: "notif.solved" };

/**
 * Sends a Telegram message through the bot API (the user must have started the bot).
 * A 403 means the user blocked the bot → turn bot notifications off for them.
 */
export async function sendBotMessage(args: { telegramId: bigint; userId: string; lang: string; type: NotificationType; actorName: string; postId?: string }) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || args.telegramId <= 0) return; // dev / seed users have non-positive ids
  const bot = process.env.NEXT_PUBLIC_BOT_USERNAME || "devcommunity_bot";
  const url = `https://t.me/${bot}?startapp=${args.postId ? `post_${args.postId}` : "feed"}`;
  const text = translate(args.lang, TEXT[args.type], { name: args.actorName });
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: Number(args.telegramId), text, disable_notification: false, reply_markup: { inline_keyboard: [[{ text: translate(args.lang, "bot.open"), url }]] } }),
      signal: AbortSignal.timeout(4000),
    });
    if (res.status === 403) await db.user.update({ where: { id: args.userId }, data: { notifyBot: false } });
  } catch (e) { console.error("[bot]", e); }
}
