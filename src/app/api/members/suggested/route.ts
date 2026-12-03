import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { memberSelect, toMember } from "@/lib/server/serialize";
import type { Member } from "@/lib/types";

/**
 * "Who to follow": people you don't follow yet, ranked by shared stack, same city / direction and
 * recent activity. `shared` lists the skills you have in common (shown as the reason).
 */
export const GET = route(async (req): Promise<{ items: { member: Member; shared: string[] }[] }> => {
  const me = await requireUser(req);
  const since = new Date(Date.now() - 30 * 86400_000);
  const rows = await db.user.findMany({
    where: { onboarded: true, id: { not: me.id }, followers: { none: { followerId: me.id } } },
    orderBy: { reputation: "desc" }, take: 200,
    select: { ...memberSelect(me.id), _count: { select: { posts: true, followers: true, following: true, comments: true } }, posts: { where: { createdAt: { gte: since } }, select: { id: true }, take: 5 } },
  });
  const mine = new Set(me.stack.map((s) => s.toLowerCase()));
  const scored = rows.map((u) => {
    const shared = u.stack.filter((s) => mine.has(s.toLowerCase()));
    const score = shared.length * 3
      + (me.city && u.city && u.city.toLowerCase() === me.city.toLowerCase() ? 2 : 0)
      + (me.role && u.role === me.role ? 1 : 0)
      + Math.min(2, u.posts.length * 0.5)
      + Math.log10(1 + u._count.followers);
    return { u, shared, score };
  }).sort((a, b) => b.score - a.score).slice(0, 12);
  return { items: scored.map(({ u, shared }) => ({ member: toMember(u), shared: shared.slice(0, 3) })) };
});
