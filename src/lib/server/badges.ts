import { db } from "@/lib/db";
import type { BadgeId } from "@/lib/types";
import { periodSince, rankPoints } from "./leaderboard";

/**
 * Achievement badges, derived from real activity on every request (nothing to backfill or drift).
 * Order = display order, rarest first.
 */
export async function badgesFor(userId: string): Promise<BadgeId[]> {
  const [u, accepted, likes, tipsSent, top] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { githubVerified: true, createdAt: true, _count: { select: { posts: true, comments: true, followers: true } } } }),
    db.$queryRaw<{ n: bigint }[]>`SELECT COUNT(*)::bigint AS n FROM "Post" p JOIN "Comment" c ON c.id = p."solvedCommentId" WHERE c."authorId" = ${userId} AND p."authorId" <> ${userId}`,
    db.$queryRaw<{ n: bigint }[]>`SELECT COUNT(*)::bigint AS n FROM "Like" l JOIN "Post" p ON p.id = l."postId" WHERE p."authorId" = ${userId} AND l."userId" <> ${userId}`,
    db.tip.count({ where: { fromId: userId } }),
    rankPoints(periodSince("week"), 10, userId),
  ]);
  if (!u) return [];
  const n = (r: { n: bigint }[]) => Number(r[0]?.n ?? 0);
  const weekRank = top.find((r) => r.uid === userId);
  const out: BadgeId[] = [];
  if (weekRank && weekRank.rank <= 10 && weekRank.points > 0) out.push("top10");
  if (n(accepted) >= 5) out.push("helper");
  if (n(likes) >= 100) out.push("popular");
  if (u._count.followers >= 25) out.push("influencer");
  if (u._count.posts >= 10) out.push("author");
  if (u._count.comments >= 50) out.push("talker");
  if (u.githubVerified) out.push("github");
  if (tipsSent > 0) out.push("supporter");
  if (n(accepted) >= 1 && !out.includes("helper")) out.push("firstAnswer");
  if (u._count.posts >= 1 && !out.includes("author")) out.push("firstPost");
  return out;
}
