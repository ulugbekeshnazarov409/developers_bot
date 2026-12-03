import { db } from "@/lib/db";
import type { NotificationType } from "@/lib/types";
import { sendBotMessage } from "./telegram-bot";

/** Records an activity notification and mirrors it to Telegram via the bot (never for your own actions). */
export async function notify(args: { userId: string; actorId: string; type: NotificationType; postId?: string }) {
  if (args.userId === args.actorId) return;
  try {
    await db.notification.create({ data: args });
    const [user, actor] = await Promise.all([
      db.user.findUnique({ where: { id: args.userId }, select: { telegramId: true, language: true, notifyBot: true, botBlocked: true } }),
      db.user.findUnique({ where: { id: args.actorId }, select: { name: true } }),
    ]);
    if (user?.notifyBot && !user.botBlocked && actor) await sendBotMessage({ telegramId: user.telegramId, userId: args.userId, lang: user.language, type: args.type, actorName: actor.name, postId: args.postId });
  } catch (e) { console.error("[notify]", e); }
}
