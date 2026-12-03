import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { reportSchema } from "@/lib/server/reports";

/** Files (or re-files) a report. Idempotent per (reporter, target); you can't report yourself. */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  const d = await body(req, reportSchema);
  const owner =
    d.targetType === "post" ? (await db.post.findUnique({ where: { id: d.targetId }, select: { authorId: true } }))?.authorId
    : d.targetType === "comment" ? (await db.comment.findUnique({ where: { id: d.targetId }, select: { authorId: true } }))?.authorId
    : (await db.user.findUnique({ where: { id: d.targetId }, select: { id: true } }))?.id;
  if (!owner) throw new HttpError(404, "not found");
  if (owner === me.id) throw new HttpError(400, "cannot report yourself");
  // light abuse guard: at most 20 reports a day per member
  const today = await db.report.count({ where: { reporterId: me.id, createdAt: { gte: new Date(Date.now() - 86400_000) } } });
  if (today >= 20) throw new HttpError(429, "report limit");
  await db.report.upsert({
    where: { reporterId_targetType_targetId: { reporterId: me.id, targetType: d.targetType, targetId: d.targetId } },
    create: { reporterId: me.id, ...d },
    update: { reason: d.reason, note: d.note, status: "open", action: null, resolvedById: null, resolvedAt: null, createdAt: new Date() },
  });
  return { ok: true };
});
