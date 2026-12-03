import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { mediaUrl } from "@/lib/server/media";
import type { MediaKind, StoryGroup } from "@/lib/types";

const TTL = 24 * 3600_000;

/** Active stories grouped by author: yours first, then unseen before seen, people you follow before the rest. */
export const GET = route(async (req): Promise<StoryGroup[]> => {
  const me = await requireUser(req);
  const rows = await db.story.findMany({
    where: { expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "asc" }, take: 300,
    include: {
      author: { select: { id: true, name: true, photoUrl: true, followers: { where: { followerId: me.id }, select: { followerId: true } } } },
      media: { select: { id: true, kind: true, width: true, height: true, duration: true } },
      views: { where: { userId: me.id }, select: { userId: true, liked: true } },
      _count: { select: { views: true } },
    },
  });
  // newest viewers of your own stories, for the avatar stack
  const ownIds = rows.filter((r) => r.authorId === me.id).map((r) => r.id);
  const recent = ownIds.length ? await db.storyView.findMany({ where: { storyId: { in: ownIds } }, orderBy: { createdAt: "desc" }, take: 60, select: { storyId: true, user: { select: { id: true, name: true, photoUrl: true } } } }) : [];
  const stack = new Map<string, { id: string; name: string; photoUrl: string | null }[]>();
  for (const v of recent) { const a = stack.get(v.storyId) ?? []; if (a.length < 3) a.push(v.user); stack.set(v.storyId, a); }
  const groups = new Map<string, StoryGroup & { follow: boolean; latest: number }>();
  for (const r of rows) {
    const g = groups.get(r.authorId) ?? { author: { id: r.author.id, name: r.author.name, photoUrl: r.author.photoUrl }, mine: r.authorId === me.id, seen: true, stories: [], follow: r.author.followers.length > 0, latest: 0 };
    const viewed = r.authorId === me.id || r.views.length > 0;
    g.stories.push({ id: r.id, media: { ...r.media, kind: r.media.kind as MediaKind, url: mediaUrl(r.media.id) }, caption: r.caption, createdAt: r.createdAt.getTime(), expiresAt: r.expiresAt.getTime(), viewed, liked: r.views[0]?.liked ?? false, views: r.authorId === me.id ? r._count.views : null, viewers: r.authorId === me.id ? stack.get(r.id) ?? [] : null });
    if (!viewed) g.seen = false;
    g.latest = Math.max(g.latest, r.createdAt.getTime());
    groups.set(r.authorId, g);
  }
  return [...groups.values()]
    .sort((a, b) => Number(b.mine) - Number(a.mine) || Number(a.seen) - Number(b.seen) || Number(b.follow) - Number(a.follow) || b.latest - a.latest)
    .slice(0, 40)
    .map((g): StoryGroup => ({ author: g.author, mine: g.mine, seen: g.seen, stories: g.stories }));
});

const createSchema = z.object({ mediaId: z.string().min(1), caption: z.string().trim().max(200).default("") });

/** Publishes one of your unattached media items as a story. */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  const { mediaId, caption } = await body(req, createSchema);
  const m = await db.media.findUnique({ where: { id: mediaId }, select: { ownerId: true, postId: true, kind: true, story: { select: { id: true } } } });
  if (!m || m.ownerId !== me.id || m.postId || m.story) throw new HttpError(404, "media not found");
  if (m.kind !== "photo" && m.kind !== "video" && m.kind !== "video_note") throw new HttpError(400, "photo or video required");
  const s = await db.story.create({ data: { authorId: me.id, mediaId, caption, expiresAt: new Date(Date.now() + TTL) }, select: { id: true } });
  return { id: s.id };
});
