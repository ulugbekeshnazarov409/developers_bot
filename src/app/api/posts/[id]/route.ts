import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { postInclude, toPost } from "@/lib/server/serialize";
import { postSchema } from "@/lib/server/schemas";

type P = { id: string };

export const GET = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const post = await db.post.findUnique({ where: { id }, include: postInclude(me.id) });
  if (!post) throw new HttpError(404, "post not found");
  return toPost(post);
});

export const PATCH = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const existing = await db.post.findUnique({ where: { id }, select: { authorId: true } });
  if (!existing) throw new HttpError(404, "post not found");
  if (existing.authorId !== me.id) throw new HttpError(403, "only the author can edit");
  const data = await body(req, postSchema.omit({ mediaIds: true }).partial()); // media is attached at creation only
  return toPost(await db.post.update({ where: { id }, data, include: postInclude(me.id) }));
});

export const DELETE = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const existing = await db.post.findUnique({ where: { id }, select: { authorId: true } });
  if (!existing) throw new HttpError(404, "post not found");
  if (existing.authorId !== me.id && !isAdmin(me)) throw new HttpError(403, "forbidden");
  await db.post.delete({ where: { id } });
  return { ok: true };
});
