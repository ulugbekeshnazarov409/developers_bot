import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { HttpError, route } from "@/lib/server/http";
import type { StoryViewer } from "@/lib/types";

type P = { id: string };

/** Who saw your story (author only), reactions first, newest first. */
export const GET = route<P>(async (req, { id }): Promise<StoryViewer[]> => {
  const me = await requireUser(req);
  const s = await db.story.findUnique({ where: { id }, select: { authorId: true } });
  if (!s || s.authorId !== me.id) throw new HttpError(404, "not found");
  const rows = await db.storyView.findMany({
    where: { storyId: id }, orderBy: [{ liked: "desc" }, { createdAt: "desc" }], take: 200,
    select: { liked: true, createdAt: true, user: { select: { id: true, name: true, username: true, photoUrl: true } } },
  });
  return rows.map((r) => ({ ...r.user, liked: r.liked, at: r.createdAt.getTime() }));
});
