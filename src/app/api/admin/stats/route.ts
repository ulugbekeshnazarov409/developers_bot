import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/server/auth";
import { HttpError, route } from "@/lib/server/http";
import type { AdminStats } from "@/lib/types";

const DAYS = 14;

type Day = { day: Date; n: bigint };

/** Real aggregates only; admin-gated by ADMIN_TELEGRAM_IDS. */
export const GET = route(async (req): Promise<AdminStats> => {
  const me = await requireUser(req);
  if (!isAdmin(me)) throw new HttpError(403, "forbidden");
  const since = new Date(Date.now() - (DAYS - 1) * 24 * 3600_000);
  since.setUTCHours(0, 0, 0, 0);

  const [users, posts, comments, likes, channels, events, uDays, pDays, cDays, kinds, topChannels, topTags, dayActive] = await Promise.all([
    db.user.count(), db.post.count(), db.comment.count(), db.like.count(), db.channel.count(), db.event.count(),
    db.$queryRaw<Day[]>`SELECT date_trunc('day', "createdAt") AS day, COUNT(*)::bigint AS n FROM "User" WHERE "createdAt" >= ${since} GROUP BY 1`,
    db.$queryRaw<Day[]>`SELECT date_trunc('day', "createdAt") AS day, COUNT(*)::bigint AS n FROM "Post" WHERE "createdAt" >= ${since} GROUP BY 1`,
    db.$queryRaw<Day[]>`SELECT date_trunc('day', "createdAt") AS day, COUNT(*)::bigint AS n FROM "Comment" WHERE "createdAt" >= ${since} GROUP BY 1`,
    db.post.groupBy({ by: ["kind"], _count: { _all: true } }),
    db.$queryRaw<{ id: string; name: string; n: bigint }[]>`SELECT c.id, c.name, COUNT(p.id)::bigint AS n FROM "Channel" c LEFT JOIN "Post" p ON p."channelId" = c.id GROUP BY c.id, c.name ORDER BY n DESC, c.name ASC LIMIT 6`,
    db.$queryRaw<{ tag: string; n: bigint }[]>`SELECT t.tag, COUNT(*)::bigint AS n FROM "Post" p, LATERAL unnest(p."tags") AS t(tag) GROUP BY t.tag ORDER BY n DESC, t.tag ASC LIMIT 8`,
    db.$queryRaw<{ n: bigint }[]>`SELECT COUNT(DISTINCT "authorId")::bigint AS n FROM (SELECT "authorId" FROM "Post" WHERE "createdAt" >= ${since} UNION ALL SELECT "authorId" FROM "Comment" WHERE "createdAt" >= ${since}) a`,
  ]);

  const key = (d: Date) => d.toISOString().slice(0, 10);
  const map = (rows: Day[]) => new Map(rows.map((r) => [key(r.day), Number(r.n)]));
  const u = map(uDays), p = map(pDays), c = map(cDays);
  const series = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(since.getTime() + i * 24 * 3600_000);
    const k = key(d);
    return { date: k, users: u.get(k) ?? 0, posts: p.get(k) ?? 0, comments: c.get(k) ?? 0 };
  });

  return {
    totals: { users, posts, comments, likes, channels, events, activeUsers: Number(dayActive[0]?.n ?? 0) },
    series,
    kinds: kinds.map((k) => ({ kind: k.kind, count: k._count._all })),
    channels: topChannels.map((r) => ({ id: r.id, name: r.name, count: Number(r.n) })),
    tags: topTags.map((r) => ({ tag: r.tag, count: Number(r.n) })),
  };
});
