import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { eventSchema } from "@/lib/server/schemas";
import { eventInclude, toEvent } from "@/lib/server/serialize";

type P = { id: string };

export const PATCH = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  if (!isAdmin(me)) throw new HttpError(403, "admin only");
  const data = await body(req, eventSchema.partial());
  return toEvent(await db.event.update({ where: { id }, data, include: eventInclude(me.id) }));
});

export const DELETE = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  if (!isAdmin(me)) throw new HttpError(403, "admin only");
  await db.event.delete({ where: { id } });
  return { ok: true };
});
