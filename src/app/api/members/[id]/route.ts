import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { HttpError, route } from "@/lib/server/http";
import { memberSelect, toMember } from "@/lib/server/serialize";

export const GET = route<{ id: string }>(async (req, { id }) => {
  const me = await requireUser(req);
  const u = await db.user.findUnique({ where: { id }, select: memberSelect(me.id) });
  if (!u) throw new HttpError(404, "member not found");
  return toMember(u);
});
