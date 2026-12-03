import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { JOB_DAYS, jobInclude, jobSchema, toJob } from "@/lib/server/jobs";

/** Active listings, newest first; `?mine=1` = the viewer's own (including closed / expired). */
export const GET = route(async (req) => {
  const me = await requireUser(req);
  const mine = new URL(req.url).searchParams.get("mine") === "1";
  const rows = await db.job.findMany({
    where: mine ? { ownerId: me.id } : { closed: false, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" }, include: jobInclude, take: 200,
  });
  return rows.map((j) => toJob(j, me));
});

/** Any member can post (max 5 open listings each). */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  const data = await body(req, jobSchema);
  const open = await db.job.count({ where: { ownerId: me.id, closed: false, expiresAt: { gt: new Date() } } });
  if (open >= 5) throw new HttpError(429, "job limit reached");
  const j = await db.job.create({ data: { ...data, ownerId: me.id, expiresAt: new Date(Date.now() + JOB_DAYS * 86_400_000) }, include: jobInclude });
  return Response.json(toJob(j, me), { status: 201 });
});
