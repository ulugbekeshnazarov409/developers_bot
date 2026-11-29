import { z } from "zod";
import { postSchema } from "@/lib/server/schemas";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { postInclude, toPost } from "@/lib/server/serialize";

const listQuery = z.object({
  channel: z.string().optional(),
  q: z.string().max(100).optional(),
  author: z.string().optional(),
  take: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().optional(),
});

/** List posts (filter by channel / author / text, cursor pagination). */
export const GET = route(async (req) => {
  const me = await requireUser(req);
  const q = listQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
  const rows = await db.post.findMany({
    where: {
      channelId: q.channel,
      authorId: q.author === "me" ? me.id : q.author,
      ...(q.q ? { OR: [{ title: { contains: q.q, mode: "insensitive" } }, { body: { contains: q.q, mode: "insensitive" } }] } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: q.take + 1,
    ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
    include: postInclude(me.id),
  });
  const next = rows.length > q.take ? rows[q.take - 1].id : null;
  return { items: rows.slice(0, q.take).map(toPost), nextCursor: next };
});

export const POST = route(async (req) => {
  const me = await requireUser(req);
  const data = await body(req, postSchema);
  if (!(await db.channel.findUnique({ where: { id: data.channelId }, select: { id: true } }))) throw new HttpError(404, "channel not found");
  const [post] = await db.$transaction([
    db.post.create({ data: { ...data, authorId: me.id }, include: postInclude(me.id) }),
    // Posting in a channel makes you a member of it.
    db.membership.upsert({ where: { userId_channelId: { userId: me.id, channelId: data.channelId } }, create: { userId: me.id, channelId: data.channelId }, update: {} }),
  ]);
  return Response.json(toPost(post), { status: 201 });
});
