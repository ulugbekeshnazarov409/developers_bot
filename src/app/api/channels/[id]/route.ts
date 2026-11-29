import { db } from "@/lib/db";
import { isAdmin, requireUser, type Viewer } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { channelUpdateSchema } from "@/lib/server/schemas";
import { channelInclude, toChannel } from "@/lib/server/serialize";

type P = { id: string };

async function authorize(me: Viewer, id: string) {
  const c = await db.channel.findUnique({ where: { id }, select: { ownerId: true } });
  if (!c) throw new HttpError(404, "channel not found");
  if (c.ownerId !== me.id && !isAdmin(me)) throw new HttpError(403, "only the owner can change this channel");
}

export const PATCH = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  await authorize(me, id);
  const data = await body(req, channelUpdateSchema);
  if (data.name && (await db.channel.findFirst({ where: { id: { not: id }, name: { equals: data.name, mode: "insensitive" } }, select: { id: true } }))) throw new HttpError(409, "name taken");
  const c = await db.channel.update({ where: { id }, data: { ...data, emoji: data.emoji || undefined }, include: channelInclude(me.id) });
  return toChannel(c, me.id);
});

export const DELETE = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  await authorize(me, id);
  if (await db.post.count({ where: { channelId: id } })) throw new HttpError(409, "channel has posts");
  await db.channel.delete({ where: { id } });
  return { ok: true };
});
