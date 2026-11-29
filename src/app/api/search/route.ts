import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { channelInclude, memberSelect, postInclude, toChannel, toMember, toPost } from "@/lib/server/serialize";
import type { SearchResults } from "@/lib/types";

export const GET = route(async (req): Promise<SearchResults> => {
  const me = await requireUser(req);
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return { posts: [], members: [], channels: [] };
  const ci = { contains: q, mode: "insensitive" as const };

  const [posts, members, channels] = await Promise.all([
    db.post.findMany({ where: { OR: [{ title: ci }, { body: ci }, { tags: { has: q.toLowerCase().replace(/^#/, "") } }] }, orderBy: { createdAt: "desc" }, take: 8, include: postInclude(me.id) }),
    db.user.findMany({ where: { onboarded: true, id: { not: me.id }, OR: [{ name: ci }, { city: ci }, { role: ci }, { stack: { has: q } }] }, orderBy: { reputation: "desc" }, take: 6, select: memberSelect(me.id) }),
    db.channel.findMany({ where: { OR: [{ name: ci }, { description: ci }] }, take: 5, include: channelInclude(me.id) }),
  ]);
  return {
    posts: posts.map(toPost),
    members: members.map((m) => toMember(m)),
    channels: channels.map((c) => toChannel(c, me.id)),
  };
});
