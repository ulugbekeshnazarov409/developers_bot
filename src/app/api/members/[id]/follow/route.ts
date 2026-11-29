import { db } from "@/lib/db";
import { HttpError } from "@/lib/server/http";
import { relation } from "@/lib/server/toggle";

export const { PUT, DELETE } = relation<{ id: string }>({
  set: (u, { id }) => {
    if (id === u.id) throw new HttpError(400, "cannot follow yourself");
    return db.follow.upsert({ where: { followerId_followingId: { followerId: u.id, followingId: id } }, create: { followerId: u.id, followingId: id }, update: {} });
  },
  unset: (u, { id }) => db.follow.deleteMany({ where: { followerId: u.id, followingId: id } }),
});
