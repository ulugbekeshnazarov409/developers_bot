import { z } from "zod";
import { db } from "@/lib/db";
import type { MediaKind, Story } from "@/lib/types";
import { mediaUrl } from "./media";

/** A story can be watched / liked / replied to while inside its 24h window, or forever once highlighted. */
export const storyAlive = (s: { expiresAt: Date; highlight: boolean }) => s.highlight || s.expiresAt > new Date();

/** Link sticker: https (or t.me) only, so a story can't smuggle javascript:/data: URLs. */
export const linkSchema = z.object({
  url: z.string().trim().max(500).url().refine((u) => /^https:\/\//i.test(u), "https only"),
  label: z.string().trim().max(40).default(""),
}).nullable();

export const storyInclude = (meId: string) => ({
  media: { select: { id: true, kind: true, width: true, height: true, duration: true } },
  views: { where: { userId: meId }, select: { userId: true, liked: true } },
  _count: { select: { views: true } },
}) as const;

type Row = {
  id: string; authorId: string; caption: string; linkUrl: string | null; linkLabel: string | null; highlight: boolean; createdAt: Date; expiresAt: Date;
  media: { id: string; kind: string; width: number | null; height: number | null; duration: number | null };
  views: { liked: boolean }[]; _count: { views: number };
};

/** Viewer-relative story. View counts and the viewer stack are only exposed to the author. */
export function toStory(r: Row, meId: string, stack: Map<string, Story["viewers"] & object> = new Map()): Story {
  const own = r.authorId === meId;
  return {
    id: r.id, media: { ...r.media, kind: r.media.kind as MediaKind, url: mediaUrl(r.media.id) }, caption: r.caption,
    link: r.linkUrl ? { url: r.linkUrl, label: r.linkLabel ?? "" } : null, highlight: r.highlight,
    createdAt: r.createdAt.getTime(), expiresAt: r.expiresAt.getTime(),
    viewed: own || r.views.length > 0, liked: r.views[0]?.liked ?? false,
    views: own ? r._count.views : null, viewers: own ? stack.get(r.id) ?? [] : null,
  };
}

/** Newest three viewers per story, for the avatar stack on your own stories. */
export async function viewerStacks(ids: string[]) {
  const stack = new Map<string, { id: string; name: string; photoUrl: string | null }[]>();
  if (!ids.length) return stack;
  const recent = await db.storyView.findMany({ where: { storyId: { in: ids } }, orderBy: { createdAt: "desc" }, take: 60, select: { storyId: true, user: { select: { id: true, name: true, photoUrl: true } } } });
  for (const v of recent) { const a = stack.get(v.storyId) ?? []; if (a.length < 3) a.push(v.user); stack.set(v.storyId, a); }
  return stack;
}
