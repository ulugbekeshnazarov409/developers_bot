import { z } from "zod";
import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/server/auth";
import { HttpError, route } from "@/lib/server/http";
import { JOB_DAYS, jobInclude, jobSchema, toJob } from "@/lib/server/jobs";

type P = { id: string };

async function owned(req: Request, id: string) {
  const me = await requireUser(req);
  const j = await db.job.findUnique({ where: { id }, select: { ownerId: true } });
  if (!j) throw new HttpError(404, "not found");
  if (j.ownerId !== me.id && !isAdmin(me)) throw new HttpError(403, "forbidden");
  return me;
}

/** Edit, close / reopen (reopening renews the 30 days). */
export const PATCH = route<P>(async (req, { id }) => {
  const me = await owned(req, id);
  const raw = await req.json().catch(() => { throw new HttpError(400, "invalid json"); });
  const data = "closed" in raw && Object.keys(raw).length === 1
    ? (z.object({ closed: z.boolean() }).parse(raw).closed ? { closed: true } : { closed: false, expiresAt: new Date(Date.now() + JOB_DAYS * 86_400_000) })
    : jobSchema.parse(raw);
  return toJob(await db.job.update({ where: { id }, data, include: jobInclude }), me);
});

export const DELETE = route<P>(async (req, { id }) => {
  await owned(req, id);
  await db.job.delete({ where: { id } });
  return { ok: true };
});
