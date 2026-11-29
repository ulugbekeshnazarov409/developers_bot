import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { memberSelect, toMember } from "@/lib/server/serialize";
import type { Explore } from "@/lib/types";

/** Discovery data computed from real rows only (no synthetic statistics). */
export const GET = route(async (req): Promise<Explore> => {
  const me = await requireUser(req);
  const since = new Date(Date.now() - 30 * 24 * 3600_000);

  const [tags, contributors, activeIds] = await Promise.all([
    db.$queryRaw<{ tag: string; count: bigint }[]>`
      SELECT t.tag, COUNT(*)::bigint AS count
      FROM "Post" p, LATERAL unnest(p."tags") AS t(tag)
      WHERE p."createdAt" >= ${since}
      GROUP BY t.tag ORDER BY count DESC, t.tag ASC LIMIT 16`,
    db.user.findMany({ where: { onboarded: true, id: { not: me.id } }, orderBy: [{ reputation: "desc" }, { posts: { _count: "desc" } }], take: 8, select: memberSelect(me.id) }),
    db.post.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, take: 40, select: { authorId: true } }),
  ]);

  const ids = [...new Set(activeIds.map((a) => a.authorId))].filter((id) => id !== me.id).slice(0, 8);
  const active = ids.length ? await db.user.findMany({ where: { id: { in: ids } }, select: memberSelect(me.id) }) : [];
  active.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));

  return { tags: tags.map((t) => ({ tag: t.tag, count: Number(t.count) })), contributors: contributors.map((m) => toMember(m)), active: active.map((m) => toMember(m)) };
});
