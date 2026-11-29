import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { memberSelect, toMember } from "@/lib/server/serialize";

export const GET = route(async (req) => {
  const me = await requireUser(req);
  const q = new URL(req.url).searchParams.get("q")?.trim();
  const rows = await db.user.findMany({
    where: {
      id: { not: me.id }, onboarded: true,
      ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { city: { contains: q, mode: "insensitive" } }, { role: { contains: q, mode: "insensitive" } }, { stack: { has: q } }] } : {}),
    },
    orderBy: { reputation: "desc" }, take: 50, select: memberSelect(me.id),
  });
  return rows.map(toMember);
});
