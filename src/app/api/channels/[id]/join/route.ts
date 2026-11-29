import { db } from "@/lib/db";
import { relation } from "@/lib/server/toggle";

export const { PUT, DELETE } = relation<{ id: string }>({
  set: (u, { id }) => db.membership.upsert({ where: { userId_channelId: { userId: u.id, channelId: id } }, create: { userId: u.id, channelId: id }, update: {} }),
  unset: (u, { id }) => db.membership.deleteMany({ where: { userId: u.id, channelId: id } }),
});
