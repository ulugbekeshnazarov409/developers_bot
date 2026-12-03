import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { sendStoryMessage } from "@/lib/server/telegram-bot";

type P = { id: string };
const schema = z.object({ text: z.string().trim().min(1).max(500) });

/** Private reply: delivered to the author's Telegram chat by the bot (Instagram's "Send message"). */
export const POST = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const { text } = await body(req, schema);
  const s = await db.story.findUnique({ where: { id }, select: { authorId: true, expiresAt: true } });
  if (!s || s.expiresAt < new Date()) throw new HttpError(404, "not found");
  if (s.authorId === me.id) throw new HttpError(400, "own story");
  await sendStoryMessage({ authorId: s.authorId, actorId: me.id, actorName: me.name, kind: "reply", text });
  return { ok: true };
});
