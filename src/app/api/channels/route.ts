import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/server/auth";
import { ensureBaseChannels } from "@/lib/server/base-data";
import { body, HttpError, route } from "@/lib/server/http";
import { channelSchema } from "@/lib/server/schemas";

const include = (viewerId: string) => ({ _count: { select: { memberships: true } }, memberships: { where: { userId: viewerId }, select: { userId: true } } });
const out = (c: { id: string; name: string; description: string; _count: { memberships: number }; memberships: unknown[] }) =>
  ({ id: c.id, name: c.name, description: c.description, members: c._count.memberships, joined: c.memberships.length > 0 });

export const GET = route(async (req) => {
  const me = await requireUser(req);
  await ensureBaseChannels();
  return (await db.channel.findMany({ orderBy: { sortOrder: "asc" }, include: include(me.id) })).map(out);
});

/** Admin only (ADMIN_TELEGRAM_IDS). */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  if (!isAdmin(me)) throw new HttpError(403, "admin only");
  const data = await body(req, channelSchema);
  return Response.json(out(await db.channel.create({ data, include: include(me.id) })), { status: 201 });
});
