import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { postSchema } from "@/lib/server/schemas";
import { postInclude, toPost } from "@/lib/server/serialize";

const listQuery = z.object({
  feed: z.enum(["foryou", "following", "latest", "trending", "question", "article", "discussion"]).optional(),
  channel: z.string().optional(),
  q: z.string().max(100).optional(),
  author: z.string().optional(),
  saved: z.coerce.boolean().optional(),
  take: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().optional(),
});

const DAY = 24 * 3600_000;

/**
 * Cursor-paginated post list.
 *  foryou    – posts in channels you joined, by people you follow, or tagged with your stack
 *  following – posts by people you follow
 *  trending  – last 14 days ordered by engagement (likes, then comments)
 *  question | article | discussion – by kind
 */
export const GET = route(async (req) => {
  const me = await requireUser(req);
  const q = listQuery.parse(Object.fromEntries(new URL(req.url).searchParams));

  const where: Prisma.PostWhereInput = {
    channelId: q.channel,
    authorId: q.author === "me" ? me.id : q.author,
    ...(q.q ? { OR: [{ title: { contains: q.q, mode: "insensitive" } }, { body: { contains: q.q, mode: "insensitive" } }] } : {}),
    ...(q.saved ? { saves: { some: { userId: me.id } } } : {}),
    ...(q.feed === "question" || q.feed === "article" || q.feed === "discussion" ? { kind: q.feed } : {}),
  };
  if (q.feed === "following") where.author = { followers: { some: { followerId: me.id } } };
  if (q.feed === "trending") where.createdAt = { gte: new Date(Date.now() - 14 * DAY) };
  if (q.feed === "foryou") {
    where.AND = [{
      OR: [
        { channel: { memberships: { some: { userId: me.id } } } },
        { author: { followers: { some: { followerId: me.id } } } },
        ...(me.stack.length ? [{ tags: { hasSome: me.stack.map((s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "")) } }] : []),
      ],
    }];
  }

  const orderBy: Prisma.PostOrderByWithRelationInput[] = q.feed === "trending"
    ? [{ likes: { _count: "desc" } }, { comments: { _count: "desc" } }, { createdAt: "desc" }, { id: "desc" }]
    : [{ createdAt: "desc" }, { id: "desc" }];

  const rows = await db.post.findMany({ where, orderBy, take: q.take + 1, ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}), include: postInclude(me.id) });
  const next = rows.length > q.take ? rows[q.take - 1].id : null;
  return { items: rows.slice(0, q.take).map(toPost), nextCursor: next };
});

export const POST = route(async (req) => {
  const me = await requireUser(req);
  const data = await body(req, postSchema);
  if (!(await db.channel.findUnique({ where: { id: data.channelId }, select: { id: true } }))) throw new HttpError(404, "channel not found");
  const { mediaIds, ...fields } = data;
  // Only the caller's own, still-unattached tray items can be attached.
  const owned = mediaIds.length ? await db.media.findMany({ where: { id: { in: mediaIds }, ownerId: me.id, postId: null }, select: { id: true } }) : [];
  const [post] = await db.$transaction([
    db.post.create({ data: { ...fields, authorId: me.id, media: { connect: owned.map((m) => ({ id: m.id })) } }, include: postInclude(me.id) }),
    // Posting in a channel makes you a member of it.
    db.membership.upsert({ where: { userId_channelId: { userId: me.id, channelId: data.channelId } }, create: { userId: me.id, channelId: data.channelId }, update: {} }),
  ]);
  return Response.json(toPost(post), { status: 201 });
});
