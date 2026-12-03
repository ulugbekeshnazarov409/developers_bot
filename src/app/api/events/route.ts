import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { eventSchema } from "@/lib/server/schemas";
import { eventInclude, toEvent } from "@/lib/server/serialize";

export const GET = route(async (req) => {
  const me = await requireUser(req);
  const scope = new URL(req.url).searchParams.get("scope");
  const now = new Date();
  const where = scope === "past" ? { date: { lt: now } } : scope === "upcoming" ? { date: { gte: now } } : undefined;
  return (await db.event.findMany({ where, orderBy: { date: scope === "past" ? "desc" : "asc" }, include: eventInclude(me.id), take: 100 })).map((e) => toEvent(e, me.id));
});

const DAY = 24 * 3600_000;

/** Any member can organise an event (max 5 upcoming per person); the creator is RSVP'd automatically. */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  const data = await body(req, eventSchema);
  if (data.date.getTime() < Date.now() - DAY) throw new HttpError(400, "date in the past");
  const upcoming = await db.event.count({ where: { ownerId: me.id, date: { gte: new Date() } } });
  if (upcoming >= 5) throw new HttpError(429, "event limit reached");
  const e = await db.event.create({ data: { ...data, ownerId: me.id, rsvps: { create: { userId: me.id } } }, include: eventInclude(me.id) });
  return Response.json(toEvent(e, me.id), { status: 201 });
});
