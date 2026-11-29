import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { commentInclude, eventInclude, memberSelect, postInclude, toComment, toEvent, toMe, toMember, toPost } from "@/lib/server/serialize";
import type { Bootstrap } from "@/lib/types";

/** One round-trip for everything the UI needs on launch. */
export const GET = route(async (req): Promise<Bootstrap> => {
  const me = await requireUser(req);
  const [channels, posts, members, events] = await Promise.all([
    db.channel.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { memberships: true } }, memberships: { where: { userId: me.id }, select: { userId: true } } } }),
    db.post.findMany({ orderBy: { createdAt: "desc" }, take: 60, include: postInclude(me.id) }),
    db.user.findMany({ where: { id: { not: me.id }, onboarded: true }, orderBy: { reputation: "desc" }, take: 100, select: memberSelect(me.id) }),
    db.event.findMany({ where: { date: { gte: new Date(Date.now() - 24 * 3600_000) } }, orderBy: { date: "asc" }, include: eventInclude(me.id) }),
  ]);
  const comments = await db.comment.findMany({ where: { postId: { in: posts.map((p) => p.id) } }, orderBy: { createdAt: "asc" }, include: commentInclude });

  return {
    me: toMe(me),
    channels: channels.map((c) => ({ id: c.id, name: c.name, description: c.description, members: c._count.memberships, joined: c.memberships.length > 0 })),
    posts: posts.map(toPost),
    comments: comments.map(toComment),
    members: members.map(toMember),
    events: events.map(toEvent),
  };
});
