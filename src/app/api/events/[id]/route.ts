import { db } from "@/lib/db";
import { isAdmin, requireUser, type Viewer } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { eventSchema } from "@/lib/server/schemas";
import { eventInclude, toEvent } from "@/lib/server/serialize";

type P = { id: string };

/** Creator or admin. */
async function guard(me: Viewer, id: string) {
  const e = await db.event.findUnique({ where: { id }, select: { ownerId: true } });
  if (!e) throw new HttpError(404, "not found");
  if (e.ownerId !== me.id && !isAdmin(me)) throw new HttpError(403, "forbidden");
}

export const PATCH = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  await guard(me, id);
  const data = await body(req, eventSchema.partial());
  return toEvent(await db.event.update({ where: { id }, data, include: eventInclude(me.id) }), me.id);
});

export const DELETE = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  await guard(me, id);
  await db.event.delete({ where: { id } });
  return { ok: true };
});
