import { z } from "zod";

export const postSchema = z.object({
  channelId: z.string().min(1),
  title: z.string().trim().min(5).max(120),
  body: z.string().trim().min(10).max(8000),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(24)).max(4).default([]),
  kind: z.enum(["question", "article", "discussion"]).default("discussion"),
  mediaIds: z.array(z.string().min(1)).max(4).default([]),
});
export const commentSchema = z.object({ body: z.string().trim().min(1).max(2000) });
export const channelSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{2,24}$/),
  name: z.string().trim().min(2).max(40),
  description: z.string().trim().max(200),
  sortOrder: z.number().int().default(0),
});
export const eventSchema = z.object({
  title: z.string().trim().min(3).max(120),
  place: z.string().trim().min(2).max(120),
  date: z.coerce.date(),
  kind: z.enum(["meetup", "workshop", "hackathon", "online", "community"]).default("meetup"),
  description: z.string().trim().max(600).default(""),
});

export const channelCreateSchema = z.object({
  name: z.string().trim().min(2).max(32),
  description: z.string().trim().max(160).default(""),
  emoji: z.string().trim().max(8).optional(),
});
export const channelUpdateSchema = channelCreateSchema.partial();
