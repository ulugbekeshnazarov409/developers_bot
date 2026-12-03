import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export type Period = "week" | "month" | "all";
const DAYS: Record<Period, number | null> = { week: 7, month: 30, all: null };
export const periodSince = (p: Period) => new Date(DAYS[p] ? Date.now() - DAYS[p]! * 86400_000 : 0);

/**
 * Contribution points earned in a window, from real activity only:
 *   post 10 · comment 2 · like received (not self) 1 · your answer accepted by someone else 15.
 * Returns the top `limit` plus `includeId`'s row (with its global rank) when given.
 */
export async function rankPoints(since: Date, limit: number, includeId?: string) {
  return db.$queryRaw<{ uid: string; points: bigint; rank: bigint }[]>`
    WITH pts AS (
      SELECT "authorId" AS uid, 10 AS p FROM "Post" WHERE "createdAt" >= ${since}
      UNION ALL SELECT "authorId", 2 FROM "Comment" WHERE "createdAt" >= ${since}
      UNION ALL SELECT p."authorId", 1 FROM "Like" l JOIN "Post" p ON p.id = l."postId" WHERE l."createdAt" >= ${since} AND l."userId" <> p."authorId"
      UNION ALL SELECT c."authorId", 15 FROM "Post" p JOIN "Comment" c ON c.id = p."solvedCommentId" WHERE c."createdAt" >= ${since} AND c."authorId" <> p."authorId"
    ), agg AS (
      SELECT pts.uid, SUM(pts.p)::bigint AS points FROM pts JOIN "User" u ON u.id = pts.uid AND u.onboarded GROUP BY pts.uid
    ), ranked AS (
      SELECT uid, points, RANK() OVER (ORDER BY points DESC)::bigint AS rank FROM agg
    )
    SELECT r.uid, r.points, r.rank FROM ranked r
    WHERE r.rank <= ${limit} ${includeId ? Prisma.sql`OR r.uid = ${includeId}` : Prisma.empty}
    ORDER BY r.rank ASC, r.uid ASC
    LIMIT ${limit + 1}`;
}
