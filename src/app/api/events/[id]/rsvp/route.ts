import { db } from "@/lib/db";
import { relation } from "@/lib/server/toggle";

export const { PUT, DELETE } = relation<{ id: string }>({
  set: (u, { id }) => db.rsvp.upsert({ where: { userId_eventId: { userId: u.id, eventId: id } }, create: { userId: u.id, eventId: id }, update: {} }),
  unset: (u, { id }) => db.rsvp.deleteMany({ where: { userId: u.id, eventId: id } }),
});
