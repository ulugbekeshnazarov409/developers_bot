import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { ensureBaseChannels } from "@/lib/server/base-data";
import { body, HttpError, route } from "@/lib/server/http";
import { channelCreateSchema } from "@/lib/server/schemas";
import { channelInclude, toChannel } from "@/lib/server/serialize";

const MAX_OWNED = 5;

export const GET = route(async (req) => {
  const me = await requireUser(req);
  await ensureBaseChannels();
  const q = new URL(req.url).searchParams.get("q")?.trim();
  const rows = await db.channel.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] } : undefined,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], include: channelInclude(me.id), take: 100,
  });
  return rows.map((c) => toChannel(c, me.id));
});

/** Any member can create a channel (max 5 each). The creator becomes its owner and joins it. */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  const data = await body(req, channelCreateSchema);
  if ((await db.channel.count({ where: { ownerId: me.id } })) >= MAX_OWNED) throw new HttpError(409, "channel limit reached");
  if (await db.channel.findFirst({ where: { name: { equals: data.name, mode: "insensitive" } }, select: { id: true } })) throw new HttpError(409, "name taken");

  const slug = data.name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 18) || "channel";
  const id = `${slug}-${randomBytes(2).toString("hex")}`;
  const channel = await db.channel.create({
    data: { id, name: data.name, description: data.description, emoji: data.emoji || null, ownerId: me.id, sortOrder: 1000, memberships: { create: { userId: me.id } } },
    include: channelInclude(me.id),
  });
  return Response.json(toChannel(channel, me.id), { status: 201 });
});
