import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { mediaUrl } from "@/lib/server/media";
import type { PostMedia } from "@/lib/types";

/** The caller's tray: media sent to the bot and not yet attached to a post (last 14 days). */
export const GET = route(async (req): Promise<PostMedia[]> => {
  const me = await requireUser(req);
  const rows = await db.media.findMany({
    where: { ownerId: me.id, postId: null, story: null, createdAt: { gte: new Date(Date.now() - 14 * 24 * 3600_000) } },
    orderBy: { createdAt: "desc" }, take: 30,
    select: { id: true, kind: true, width: true, height: true, duration: true },
  });
  return rows.map((m) => ({ ...m, kind: m.kind as PostMedia["kind"], url: mediaUrl(m.id) }));
});
