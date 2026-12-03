import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { periodSince, rankPoints, type Period } from "@/lib/server/leaderboard";
import { memberSelect, toMember } from "@/lib/server/serialize";
import type { Leaderboard } from "@/lib/types";

const LIMIT = 50;

/** Contribution leaderboard for a period, plus the caller's own rank. */
export const GET = route(async (req): Promise<Leaderboard> => {
  const me = await requireUser(req);
  const q = new URL(req.url).searchParams.get("period");
  const period: Period = q === "month" || q === "all" ? q : "week";
  const rows = await rankPoints(periodSince(period), LIMIT, me.id);
  const users = await db.user.findMany({ where: { id: { in: rows.map((r) => r.uid) } }, select: memberSelect(me.id) });
  const byId = new Map(users.map((u) => [u.id, toMember(u)]));
  const items = rows.filter((r) => r.rank <= LIMIT && byId.has(r.uid)).slice(0, LIMIT)
    .map((r) => ({ member: byId.get(r.uid)!, points: Number(r.points), rank: Number(r.rank), me: r.uid === me.id }));
  const mine = rows.find((r) => r.uid === me.id);
  return { period, items, me: mine ? { points: Number(mine.points), rank: Number(mine.rank) } : null };
});
