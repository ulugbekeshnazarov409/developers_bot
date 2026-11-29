import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import type { ActivityItem } from "@/lib/types";

const excerpt = (md: string) => md.replace(/```[\s\S]*?```/g, " ").replace(/[*`#>_~\[\]()!-]/g, "").replace(/\s+/g, " ").trim().slice(0, 140);

/** A member's recent public activity: posts and comments, newest first. */
export const GET = route<{ id: string }>(async (req, { id }) => {
  await requireUser(req);
  const [posts, comments] = await Promise.all([
    db.post.findMany({ where: { authorId: id }, orderBy: { createdAt: "desc" }, take: 15, select: { id: true, title: true, body: true, createdAt: true } }),
    db.comment.findMany({ where: { authorId: id }, orderBy: { createdAt: "desc" }, take: 15, select: { id: true, body: true, createdAt: true, post: { select: { id: true, title: true } } } }),
  ]);
  const items: ActivityItem[] = [
    ...posts.map((p) => ({ id: `p-${p.id}`, type: "post" as const, at: p.createdAt.getTime(), post: { id: p.id, title: p.title }, excerpt: excerpt(p.body) })),
    ...comments.map((c) => ({ id: `c-${c.id}`, type: "comment" as const, at: c.createdAt.getTime(), post: c.post, excerpt: excerpt(c.body) })),
  ].sort((a, b) => b.at - a.at).slice(0, 25);
  return items;
});
