import { db } from "@/lib/db";
import type { NotificationType } from "@/lib/types";
import { tgCallStatus } from "./bot-api";
import { isLang, s, type Lang } from "./bot/strings";
import { cut, deepBtn, esc } from "./bot/ui";

const KEY = { like: "nLike", comment: "nComment", follow: "nFollow", solved: "nSolved" } as const;

/**
 * Pushes an activity notification as a formatted card with an "open" button straight into the post.
 * A 403 means the user blocked the bot → turn bot notifications off for them.
 */
export async function sendBotMessage(args: { telegramId: bigint; userId: string; lang: string; type: NotificationType; actorName: string; postId?: string }) {
  if (!process.env.TELEGRAM_BOT_TOKEN || args.telegramId <= 0) return; // dev / seed users have non-positive ids
  const lang: Lang = isLang(args.lang) ? args.lang : "en";
  const post = args.postId ? await db.post.findUnique({ where: { id: args.postId }, select: { title: true } }) : null;
  const text = `${s(lang, KEY[args.type], { name: esc(args.actorName) })}${post ? `\n<i>${esc(cut(post.title, 80))}</i>` : ""}`;
  const start = args.postId ? `post_${args.postId}` : "feed";
  const res = await tgCallStatus("sendMessage", {
    chat_id: Number(args.telegramId), text, parse_mode: "HTML", link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: [[deepBtn(s(lang, "bOpen"), start)]] },
  });
  if (res.status === 403) await db.user.update({ where: { id: args.userId }, data: { notifyBot: false } });
}
