import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, route } from "@/lib/server/http";
import { toMe } from "@/lib/server/serialize";

const profileSchema = z.object({
  name: z.string().trim().min(2).max(60),
  role: z.string().max(30),
  level: z.enum(["junior", "middle", "senior"]),
  tone: z.enum(["concise", "balanced", "detailed"]),
  language: z.enum(["uz", "en", "ru"]),
  stack: z.array(z.string().max(30)).max(30),
  goals: z.array(z.string().max(30)).max(10),
  bio: z.string().max(300).optional(),
  city: z.string().max(60).optional(),
  onboarded: z.boolean().optional(),
  notifyBot: z.boolean().optional(),
});

export const GET = route(async (req) => toMe(await requireUser(req)));

/** Create/replace profile (onboarding result). */
export const PUT = route(async (req) => {
  const me = await requireUser(req);
  const data = await body(req, profileSchema);
  return toMe(await db.user.update({ where: { id: me.id }, data: { ...data, onboarded: data.onboarded ?? true } }));
});

export const PATCH = route(async (req) => {
  const me = await requireUser(req);
  const data = await body(req, profileSchema.partial());
  return toMe(await db.user.update({ where: { id: me.id }, data }));
});

/** Deletes the account and (via cascade) all of its posts, comments, likes, follows. */
export const DELETE = route(async (req) => {
  const me = await requireUser(req);
  await db.user.delete({ where: { id: me.id } });
  return { ok: true };
});
