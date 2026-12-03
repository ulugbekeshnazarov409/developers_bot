import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { linkSchema, storyAlive } from "@/lib/server/stories";

type P = { id: string };

/** Marks a story as seen by the caller (idempotent; authors don't count themselves). */
export const POST = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const s = await db.story.findUnique({ where: { id }, select: { authorId: true, expiresAt: true, highlight: true } });
  if (!s || !storyAlive(s)) throw new HttpError(404, "not found");
  if (s.authorId !== me.id) await db.storyView.upsert({ where: { storyId_userId: { storyId: id, userId: me.id } }, create: { storyId: id, userId: me.id }, update: {} });
  return { ok: true };
});

/** Author removes their story (and its media). */
export const DELETE = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const s = await db.story.findUnique({ where: { id }, select: { authorId: true, mediaId: true } });
  if (!s || s.authorId !== me.id) throw new HttpError(404, "not found");
  await db.media.delete({ where: { id: s.mediaId } }); // cascades to the story and its views
  return { ok: true };
});

const patchSchema = z.object({ caption: z.string().trim().max(200).optional(), link: linkSchema.optional(), highlight: z.boolean().optional() });

/** Author edits the caption / link sticker, or pins the story to their profile highlights (max 30). */
export const PATCH = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const d = await body(req, patchSchema);
  const s = await db.story.findUnique({ where: { id }, select: { authorId: true, expiresAt: true, highlight: true } });
  if (!s || s.authorId !== me.id) throw new HttpError(404, "not found");
  if (d.highlight && !s.highlight) {
    if (s.expiresAt < new Date()) throw new HttpError(404, "not found"); // expired and never pinned → gone
    if (await db.story.count({ where: { authorId: me.id, highlight: true } }) >= 30) throw new HttpError(409, "highlight limit");
  }
  await db.story.update({ where: { id }, data: {
    caption: d.caption,
    highlight: d.highlight,
    ...(d.link !== undefined && { linkUrl: d.link?.url ?? null, linkLabel: d.link?.label || null }),
  } });
  return { ok: true };
});
