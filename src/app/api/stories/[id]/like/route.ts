import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { storyAlive } from "@/lib/server/stories";
import { HttpError, route } from "@/lib/server/http";
import { sendStoryMessage } from "@/lib/server/telegram-bot";

type P = { id: string };

async function set(req: Request, id: string, liked: boolean) {
  const me = await requireUser(req);
  const s = await db.story.findUnique({ where: { id }, select: { authorId: true, expiresAt: true, highlight: true } });
  if (!s || !storyAlive(s)) throw new HttpError(404, "not found");
  if (s.authorId === me.id) throw new HttpError(400, "own story");
  const prev = await db.storyView.findUnique({ where: { storyId_userId: { storyId: id, userId: me.id } }, select: { liked: true } });
  await db.storyView.upsert({ where: { storyId_userId: { storyId: id, userId: me.id } }, create: { storyId: id, userId: me.id, liked }, update: { liked } });
  if (liked && !prev?.liked) await sendStoryMessage({ authorId: s.authorId, actorId: me.id, actorName: me.name, kind: "like" });
  return { liked };
}

export const PUT = route<P>((req, { id }) => set(req, id, true));
export const DELETE = route<P>((req, { id }) => set(req, id, false));
