import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { notify } from "@/lib/server/notify";

const schema = z.object({ commentId: z.string().nullable() });

/** The post author marks (or clears) the accepted answer. */
export const PUT = route<{ id: string }>(async (req, { id }) => {
  const me = await requireUser(req);
  const { commentId } = await body(req, schema);
  const post = await db.post.findUnique({ where: { id }, select: { authorId: true } });
  if (!post) throw new HttpError(404, "post not found");
  if (post.authorId !== me.id) throw new HttpError(403, "only the author can mark a solution");

  if (commentId) {
    const c = await db.comment.findFirst({ where: { id: commentId, postId: id }, select: { authorId: true } });
    if (!c) throw new HttpError(404, "comment not found");
    await db.post.update({ where: { id }, data: { solvedCommentId: commentId } });
    await notify({ userId: c.authorId, actorId: me.id, type: "solved", postId: id });
  } else {
    await db.post.update({ where: { id }, data: { solvedCommentId: null } });
  }
  return { ok: true, solvedCommentId: commentId };
});
