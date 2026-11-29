import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { ensureBaseChannels } from "@/lib/server/base-data";
import { route } from "@/lib/server/http";
import { eventInclude, memberSelect, postInclude, toEvent, toMe, toMember, toPost } from "@/lib/server/serialize";
import type { Bootstrap } from "@/lib/types";

const PAGE = 20;

/** One round-trip for everything the UI needs on launch (comments load lazily per post). */
export const GET = route(async (req): Promise<Bootstrap> => {
  const me = await requireUser(req);
  await ensureBaseChannels();
  const [channels, posts, members, events, unread] = await Promise.all([
    db.channel.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { memberships: true } }, memberships: { where: { userId: me.id }, select: { userId: true } } } }),
    db.post.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: PAGE + 1, include: postInclude(me.id) }),
    db.user.findMany({ where: { id: { not: me.id }, onboarded: true }, orderBy: { reputation: "desc" }, take: 50, select: memberSelect(me.id) }),
    db.event.findMany({ where: { date: { gte: new Date(Date.now() - 24 * 3600_000) } }, orderBy: { date: "asc" }, include: eventInclude(me.id) }),
    db.notification.count({ where: { userId: me.id, readAt: null } }),
  ]);

  return {
    me: toMe(me),
    channels: channels.map((c) => ({ id: c.id, name: c.name, description: c.description, members: c._count.memberships, joined: c.memberships.length > 0 })),
    posts: posts.slice(0, PAGE).map(toPost),
    nextCursor: posts.length > PAGE ? posts[PAGE - 1].id : null,
    members: members.map(toMember),
    events: events.map(toEvent),
    unread,
  };
});
