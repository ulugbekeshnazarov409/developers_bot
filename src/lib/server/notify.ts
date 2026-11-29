import { db } from "@/lib/db";
import type { NotificationType } from "@/lib/types";

/** Records an activity notification (never for your own actions). Failures must not break the main request. */
export async function notify(args: { userId: string; actorId: string; type: NotificationType; postId?: string }) {
  if (args.userId === args.actorId) return;
  try { await db.notification.create({ data: args }); } catch (e) { console.error("[notify]", e); }
}
