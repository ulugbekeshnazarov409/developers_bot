import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { channelSchema } from "@/lib/server/schemas";

type P = { id: string };
const adminOnly = async (req: Request) => { const me = await requireUser(req); if (!isAdmin(me)) throw new HttpError(403, "admin only"); };

export const PATCH = route<P>(async (req, { id }) => {
  await adminOnly(req);
  const data = await body(req, channelSchema.omit({ id: true }).partial());
  return db.channel.update({ where: { id }, data });
});

export const DELETE = route<P>(async (req, { id }) => {
  await adminOnly(req);
  if (await db.post.count({ where: { channelId: id } })) throw new HttpError(409, "channel has posts");
  await db.channel.delete({ where: { id } });
  return { ok: true };
});
