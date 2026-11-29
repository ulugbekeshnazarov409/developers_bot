import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { memberSelect, toMember } from "@/lib/server/serialize";

export const GET = route(async (req) => {
  const me = await requireUser(req);
  const params = new URL(req.url).searchParams;
  const q = params.get("q")?.trim();
  const nearby = params.get("sort") === "nearby" && me.latitude != null && me.longitude != null;
  const origin = me.latitude != null && me.longitude != null ? { latitude: me.latitude, longitude: me.longitude } : null;
  const rows = await db.user.findMany({
    where: {
      id: { not: me.id }, onboarded: true,
      ...(nearby ? { locationShared: true, latitude: { not: null } } : {}),
      ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { city: { contains: q, mode: "insensitive" } }, { role: { contains: q, mode: "insensitive" } }, { stack: { has: q } }] } : {}),
    },
    orderBy: { reputation: "desc" }, take: nearby ? 300 : 50, select: memberSelect(me.id),
  });
  const members = rows.map((r) => toMember(r, origin));
  return nearby ? members.sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9)).slice(0, 50) : members;
});
