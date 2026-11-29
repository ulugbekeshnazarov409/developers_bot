import { db } from "@/lib/db";
import { relation } from "@/lib/server/toggle";

export const { PUT, DELETE } = relation<{ id: string }>({
  set: (u, { id }) => db.like.upsert({ where: { userId_postId: { userId: u.id, postId: id } }, create: { userId: u.id, postId: id }, update: {} }),
  unset: (u, { id }) => db.like.deleteMany({ where: { userId: u.id, postId: id } }),
});
