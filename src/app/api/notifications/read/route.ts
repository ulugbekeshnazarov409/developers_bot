import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";

/** Marks every notification as read. */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  await db.notification.updateMany({ where: { userId: me.id, readAt: null }, data: { readAt: new Date() } });
  return { ok: true };
});
