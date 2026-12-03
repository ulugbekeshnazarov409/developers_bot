import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, route } from "@/lib/server/http";
import { toMe } from "@/lib/server/serialize";
import { prefsSchema } from "@/lib/prefs-schema";
import type { Prisma } from "@/generated/prisma/client";

const split = ({ preferences, ...rest }: { preferences?: unknown } & Record<string, unknown>) => ({ ...rest, ...(preferences ? { preferences: preferences as Prisma.InputJsonValue } : {}) });

const profileSchema = z.object({
  name: z.string().trim().min(2).max(60),
  role: z.string().max(30),
  level: z.enum(["student", "beginner", "junior", "middle", "senior", "lead"]),
  tone: z.enum(["concise", "balanced", "detailed"]),
  language: z.enum(["uz", "en", "ru"]),
  directions: z.array(z.string().max(30)).max(8),
  headline: z.string().trim().max(80),
  onboardingStep: z.number().int().min(0).max(10),
  stack: z.array(z.string().max(30)).max(60),
  goals: z.array(z.string().max(30)).max(10),
  bio: z.string().max(300).optional(),
  city: z.string().max(60).optional(),
  onboarded: z.boolean().optional(),
  notifyBot: z.boolean().optional(),
  openToWork: z.boolean().optional(),
  preferences: prefsSchema.optional(),
});

export const GET = route(async (req) => toMe(await requireUser(req)));

/** Create/replace profile (onboarding result). */
export const PUT = route(async (req) => {
  const me = await requireUser(req);
  const data = await body(req, profileSchema.partial({ directions: true, headline: true, onboardingStep: true }));
  const user = await db.user.update({ where: { id: me.id }, data: { ...split(data), onboarded: data.onboarded ?? true } as Prisma.UserUpdateInput });
  // First completed onboarding: join the default channels so "For you" is never empty.
  if (!me.onboarded && user.onboarded) {
    const defaults = await db.channel.findMany({ where: { id: { in: ["general", "qa"] } }, select: { id: true } });
    await db.membership.createMany({ data: defaults.map((c) => ({ userId: user.id, channelId: c.id })), skipDuplicates: true });
  }
  return toMe(user);
});

export const PATCH = route(async (req) => {
  const me = await requireUser(req);
  const data = await body(req, profileSchema.partial());
  return toMe(await db.user.update({ where: { id: me.id }, data: split(data) as Prisma.UserUpdateInput }));
});

/** Deletes the account and (via cascade) all of its posts, comments, likes, follows. */
export const DELETE = route(async (req) => {
  const me = await requireUser(req);
  await db.user.delete({ where: { id: me.id } });
  return { ok: true };
});
