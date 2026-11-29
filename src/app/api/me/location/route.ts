import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, route } from "@/lib/server/http";
import { toMe } from "@/lib/server/serialize";

const schema = z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) });
/** ~1 km grid: precise enough for "nearby", too coarse to locate a person. */
const coarse = (n: number) => Math.round(n * 100) / 100;

export const PUT = route(async (req) => {
  const me = await requireUser(req);
  const { latitude, longitude } = await body(req, schema);
  return toMe(await db.user.update({ where: { id: me.id }, data: { latitude: coarse(latitude), longitude: coarse(longitude), locationAt: new Date() } }));
});

export const PATCH = route(async (req) => {
  const me = await requireUser(req);
  const { shared } = await body(req, z.object({ shared: z.boolean() }));
  return toMe(await db.user.update({ where: { id: me.id }, data: { locationShared: shared && me.latitude != null } }));
});

export const DELETE = route(async (req) => {
  const me = await requireUser(req);
  return toMe(await db.user.update({ where: { id: me.id }, data: { latitude: null, longitude: null, locationAt: null, locationShared: false } }));
});
