import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { linkSchema, storyInclude, toStory, viewerStacks } from "@/lib/server/stories";
import type { StoryGroup } from "@/lib/types";

const TTL = 24 * 3600_000;

/** Active stories grouped by author: yours first, then unseen before seen, people you follow before the rest. */
export const GET = route(async (req): Promise<StoryGroup[]> => {
  const me = await requireUser(req);
  const rows = await db.story.findMany({
    where: { expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "asc" }, take: 300,
    include: {
      ...storyInclude(me.id),
      author: { select: { id: true, name: true, photoUrl: true, followers: { where: { followerId: me.id }, select: { followerId: true } } } },
    },
  });
  const stack = await viewerStacks(rows.filter((r) => r.authorId === me.id).map((r) => r.id));
  const groups = new Map<string, StoryGroup & { follow: boolean; latest: number }>();
  for (const r of rows) {
    const g = groups.get(r.authorId) ?? { author: { id: r.author.id, name: r.author.name, photoUrl: r.author.photoUrl }, mine: r.authorId === me.id, seen: true, stories: [], follow: r.author.followers.length > 0, latest: 0 };
    const st = toStory(r, me.id, stack);
    g.stories.push(st);
    if (!st.viewed) g.seen = false;
    g.latest = Math.max(g.latest, r.createdAt.getTime());
    groups.set(r.authorId, g);
  }
  return [...groups.values()]
    .sort((a, b) => Number(b.mine) - Number(a.mine) || Number(a.seen) - Number(b.seen) || Number(b.follow) - Number(a.follow) || b.latest - a.latest)
    .slice(0, 40)
    .map((g): StoryGroup => ({ author: g.author, mine: g.mine, seen: g.seen, stories: g.stories }));
});

const createSchema = z.object({ mediaId: z.string().min(1), caption: z.string().trim().max(200).default(""), link: linkSchema.optional() });

/** Publishes one of your unattached media items as a story. */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  const { mediaId, caption, link } = await body(req, createSchema);
  const m = await db.media.findUnique({ where: { id: mediaId }, select: { ownerId: true, postId: true, kind: true, story: { select: { id: true } } } });
  if (!m || m.ownerId !== me.id || m.postId || m.story) throw new HttpError(404, "media not found");
  if (m.kind !== "photo" && m.kind !== "video" && m.kind !== "video_note") throw new HttpError(400, "photo or video required");
  const s = await db.story.create({ data: { authorId: me.id, mediaId, caption, linkUrl: link?.url ?? null, linkLabel: link?.label || null, expiresAt: new Date(Date.now() + TTL) }, select: { id: true } });
  return { id: s.id };
});
