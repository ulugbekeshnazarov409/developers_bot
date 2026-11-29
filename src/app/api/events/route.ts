import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { eventSchema } from "@/lib/server/schemas";
import { eventInclude, toEvent } from "@/lib/server/serialize";

export const GET = route(async (req) => {
  const me = await requireUser(req);
  const scope = new URL(req.url).searchParams.get("scope");
  const now = new Date();
  const where = scope === "past" ? { date: { lt: now } } : scope === "upcoming" ? { date: { gte: now } } : undefined;
  return (await db.event.findMany({ where, orderBy: { date: scope === "past" ? "desc" : "asc" }, include: eventInclude(me.id), take: 100 })).map(toEvent);
});

/** Admin only (ADMIN_TELEGRAM_IDS). */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  if (!isAdmin(me)) throw new HttpError(403, "admin only");
  const data = await body(req, eventSchema);
  return Response.json(toEvent(await db.event.create({ data, include: eventInclude(me.id) })), { status: 201 });
});
