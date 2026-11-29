import { db } from "@/lib/db";
import { relation } from "@/lib/server/toggle";

export const { PUT, DELETE } = relation<{ id: string }>({
  set: (u, { id }) => db.save.upsert({ where: { userId_postId: { userId: u.id, postId: id } }, create: { userId: u.id, postId: id }, update: {} }),
  unset: (u, { id }) => db.save.deleteMany({ where: { userId: u.id, postId: id } }),
});
