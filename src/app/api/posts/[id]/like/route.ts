import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { HttpError, route } from "@/lib/server/http";
import { notify } from "@/lib/server/notify";

type P = { id: string };

export const PUT = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const post = await db.post.findUnique({ where: { id }, select: { authorId: true } });
  if (!post) throw new HttpError(404, "post not found");
  const key = { userId_postId: { userId: me.id, postId: id } };
  const existing = await db.like.findUnique({ where: key });
  if (!existing) {
    await db.like.create({ data: { userId: me.id, postId: id } });
    await notify({ userId: post.authorId, actorId: me.id, type: "like", postId: id });
  }
  return { ok: true };
});

export const DELETE = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  await db.like.deleteMany({ where: { userId: me.id, postId: id } });
  return { ok: true };
});
