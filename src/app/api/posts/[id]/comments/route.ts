import { commentSchema } from "@/lib/server/schemas";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { notify } from "@/lib/server/notify";
import { commentInclude, toComment } from "@/lib/server/serialize";

type P = { id: string };

export const GET = route<P>(async (req, { id }) => {
  await requireUser(req);
  const rows = await db.comment.findMany({ where: { postId: id }, orderBy: { createdAt: "asc" }, include: commentInclude });
  return rows.map(toComment);
});

export const POST = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const data = await body(req, commentSchema);
  const post = await db.post.findUnique({ where: { id }, select: { authorId: true } });
  if (!post) throw new HttpError(404, "post not found");
  const c = await db.comment.create({ data: { postId: id, authorId: me.id, body: data.body }, include: commentInclude });
  await notify({ userId: post.authorId, actorId: me.id, type: "comment", postId: id });
  return Response.json(toComment(c), { status: 201 });
});
