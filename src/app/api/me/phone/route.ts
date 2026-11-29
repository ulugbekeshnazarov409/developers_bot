import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { toMe } from "@/lib/server/serialize";

/** Removes the stored number (it is only ever written by the bot webhook after Telegram's contact share). */
export const DELETE = route(async (req) => {
  const me = await requireUser(req);
  return toMe(await db.user.update({ where: { id: me.id }, data: { phone: null } }));
});
