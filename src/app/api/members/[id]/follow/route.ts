import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { HttpError, route } from "@/lib/server/http";
import { notify } from "@/lib/server/notify";

type P = { id: string };

export const PUT = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  if (id === me.id) throw new HttpError(400, "cannot follow yourself");
  const key = { followerId_followingId: { followerId: me.id, followingId: id } };
  if (!(await db.follow.findUnique({ where: key }))) {
    await db.follow.create({ data: { followerId: me.id, followingId: id } });
    await notify({ userId: id, actorId: me.id, type: "follow" });
  }
  return { ok: true };
});

export const DELETE = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  await db.follow.deleteMany({ where: { followerId: me.id, followingId: id } });
  return { ok: true };
});
