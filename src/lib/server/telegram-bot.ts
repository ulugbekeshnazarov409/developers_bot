import { db } from "@/lib/db";
import type { NotificationType } from "@/lib/types";
import { tgCallStatus, unreachable } from "./bot-api";
import { isLang, s, type Lang } from "./bot/strings";
import { cut, deepBtn, esc } from "./bot/ui";

const KEY = { like: "nLike", comment: "nComment", follow: "nFollow", solved: "nSolved", tip: "nTip" } as const;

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
  // Don't flip the member's preference: park the chat as unreachable until they open the bot again.
  if (unreachable(res)) await db.user.update({ where: { id: args.userId }, data: { botBlocked: true } });
}

/** Story reply / reaction → straight to the author's chat with a button to the sender's profile. Respects `notifyBot`. */
export async function sendStoryMessage(args: { authorId: string; actorId: string; actorName: string; kind: "reply" | "like"; text?: string }) {
  if (!process.env.TELEGRAM_BOT_TOKEN || args.authorId === args.actorId) return;
  const u = await db.user.findUnique({ where: { id: args.authorId }, select: { telegramId: true, language: true, notifyBot: true, botBlocked: true } });
  if (!u || !u.notifyBot || u.botBlocked || u.telegramId <= 0) return;
  const lang: Lang = isLang(u.language) ? u.language : "en";
  const head = s(lang, args.kind === "reply" ? "nStoryReply" : "nStoryLike", { name: esc(args.actorName) });
  const text = args.kind === "reply" && args.text ? `${head}\n\n<i>${esc(cut(args.text, 500))}</i>` : head;
  const res = await tgCallStatus("sendMessage", {
    chat_id: Number(u.telegramId), text, parse_mode: "HTML", link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: [[deepBtn(s(lang, "bOpenProfile"), `dev_${args.actorId}`)]] },
  });
  if (unreachable(res)) await db.user.update({ where: { id: args.authorId }, data: { botBlocked: true } });
}
