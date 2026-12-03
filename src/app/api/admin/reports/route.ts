import { z } from "zod";
import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { REPORT_TARGETS } from "@/lib/server/reports";
import type { AdminReport } from "@/lib/types";

const excerpt = (s: string, n = 220) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s);

async function admin(req: Request) {
  const me = await requireUser(req);
  if (!isAdmin(me)) throw new HttpError(403, "forbidden");
  return me;
}

/** Open reports grouped by target (most-reported first), with a preview of what was reported. */
export const GET = route(async (req): Promise<{ items: AdminReport[] }> => {
  await admin(req);
  const rows = await db.report.findMany({ where: { status: "open" }, orderBy: { createdAt: "desc" }, take: 500, select: { targetType: true, targetId: true, reason: true, note: true, createdAt: true } });
  const groups = new Map<string, AdminReport>();
  for (const r of rows) {
    const k = `${r.targetType}:${r.targetId}`;
    const g = groups.get(k) ?? { targetType: r.targetType as AdminReport["targetType"], targetId: r.targetId, count: 0, reasons: {}, notes: [], latestAt: r.createdAt.getTime(), target: null };
    g.count++; g.reasons[r.reason] = (g.reasons[r.reason] ?? 0) + 1;
    if (r.note && g.notes.length < 5) g.notes.push(r.note);
    groups.set(k, g);
  }
  const items = [...groups.values()].sort((a, b) => b.count - a.count || b.latestAt - a.latestAt).slice(0, 60);
  const ids = (t: string) => items.filter((i) => i.targetType === t).map((i) => i.targetId);
  const author = { select: { id: true, name: true } } as const;
  const [posts, comments, users] = await Promise.all([
    db.post.findMany({ where: { id: { in: ids("post") } }, select: { id: true, title: true, body: true, author } }),
    db.comment.findMany({ where: { id: { in: ids("comment") } }, select: { id: true, body: true, postId: true, author } }),
    db.user.findMany({ where: { id: { in: ids("user") } }, select: { id: true, name: true, bio: true, username: true } }),
  ]);
  for (const i of items) {
    if (i.targetType === "post") { const p = posts.find((x) => x.id === i.targetId); i.target = p ? { title: p.title, excerpt: excerpt(p.body), author: p.author, postId: p.id } : null; }
    else if (i.targetType === "comment") { const c = comments.find((x) => x.id === i.targetId); i.target = c ? { title: null, excerpt: excerpt(c.body), author: c.author, postId: c.postId } : null; }
    else { const u = users.find((x) => x.id === i.targetId); i.target = u ? { title: u.username ? `@${u.username}` : null, excerpt: excerpt(u.bio), author: { id: u.id, name: u.name }, postId: null } : null; }
  }
  return { items };
});

const decide = z.object({ targetType: z.enum(REPORT_TARGETS), targetId: z.string().min(1), decision: z.enum(["remove", "dismiss"]) });

/** Resolves every open report on a target. "remove" deletes the post / comment (profiles are only marked reviewed). */
export const PATCH = route(async (req) => {
  const me = await admin(req);
  const d = await body(req, decide);
  const removed = d.decision === "remove" && d.targetType !== "user";
  if (removed) {
    if (d.targetType === "post") await db.post.deleteMany({ where: { id: d.targetId } });
    else await db.comment.deleteMany({ where: { id: d.targetId } });
  }
  const r = await db.report.updateMany({
    where: { targetType: d.targetType, targetId: d.targetId, status: "open" },
    data: { status: d.decision === "dismiss" ? "dismissed" : "resolved", action: removed ? "removed" : "none", resolvedById: me.id, resolvedAt: new Date() },
  });
  return { ok: true, resolved: r.count };
});
