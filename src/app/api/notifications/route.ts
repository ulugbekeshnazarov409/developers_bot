import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { notificationInclude, toNotification } from "@/lib/server/serialize";

export const GET = route(async (req) => {
  const me = await requireUser(req);
  if (new URL(req.url).searchParams.get("count")) return { unread: await db.notification.count({ where: { userId: me.id, readAt: null } }) };
  const [rows, unread] = await Promise.all([
    db.notification.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, take: 40, include: notificationInclude }),
    db.notification.count({ where: { userId: me.id, readAt: null } }),
  ]);
  return { items: rows.map(toNotification), unread };
});
