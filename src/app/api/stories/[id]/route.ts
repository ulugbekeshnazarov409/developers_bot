import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";

type P = { id: string };

/** Marks a story as seen by the caller (idempotent; authors don't count themselves). */
export const POST = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const s = await db.story.findUnique({ where: { id }, select: { authorId: true, expiresAt: true } });
  if (!s || s.expiresAt < new Date()) throw new HttpError(404, "not found");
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

const patchSchema = z.object({ caption: z.string().trim().max(200) });

/** Author edits the caption. */
export const PATCH = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const { caption } = await body(req, patchSchema);
  const s = await db.story.findUnique({ where: { id }, select: { authorId: true } });
  if (!s || s.authorId !== me.id) throw new HttpError(404, "not found");
  await db.story.update({ where: { id }, data: { caption } });
  return { ok: true };
});
