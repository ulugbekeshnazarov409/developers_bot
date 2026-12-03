import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";

/** The Mini App got "allow messages" from Telegram → the bot can reach this member again. */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  if (me.botBlocked) await db.user.update({ where: { id: me.id }, data: { botBlocked: false } });
  return { ok: true };
});
