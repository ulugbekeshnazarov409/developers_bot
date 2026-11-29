import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { commentInclude, toComment } from "@/lib/server/serialize";
import { commentSchema } from "@/lib/server/schemas";

type P = { id: string };

export const PATCH = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const c = await db.comment.findUnique({ where: { id }, select: { authorId: true } });
  if (!c) throw new HttpError(404, "comment not found");
  if (c.authorId !== me.id) throw new HttpError(403, "only the author can edit");
  const data = await body(req, commentSchema);
  return toComment(await db.comment.update({ where: { id }, data, include: commentInclude }));
});

export const DELETE = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const c = await db.comment.findUnique({ where: { id }, select: { authorId: true } });
  if (!c) throw new HttpError(404, "comment not found");
  if (c.authorId !== me.id && !isAdmin(me)) throw new HttpError(403, "forbidden");
  await db.comment.delete({ where: { id } });
  return { ok: true };
});
