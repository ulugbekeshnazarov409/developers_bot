import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/server/auth";
import { HttpError, route } from "@/lib/server/http";
import type { AdminUsers } from "@/lib/types";

const PAGE = 10;
const ORDER: Record<string, Prisma.UserOrderByWithRelationInput> = {
  joined: { createdAt: "desc" },
  reputation: { reputation: "desc" },
  posts: { posts: { _count: "desc" } },
  comments: { comments: { _count: "desc" } },
};

/** Paged, searchable member table for the admin panel. Real rows only; admin-gated. */
export const GET = route(async (req): Promise<AdminUsers> => {
  const me = await requireUser(req);
  if (!isAdmin(me)) throw new HttpError(403, "forbidden");
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") ?? "").trim().slice(0, 60);
  const sort = ORDER[sp.get("sort") ?? ""] ?? ORDER.joined;
  const page = Math.max(0, Number(sp.get("page")) || 0);
  const where: Prisma.UserWhereInput = q
    ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { username: { contains: q, mode: "insensitive" } }, { role: { contains: q, mode: "insensitive" } }] }
    : {};
  const [total, rows] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where, orderBy: [sort, { id: "asc" }], skip: page * PAGE, take: PAGE,
      select: { id: true, name: true, username: true, role: true, level: true, photoUrl: true, reputation: true, createdAt: true, _count: { select: { posts: true, comments: true } } },
    }),
  ]);
  return {
    total, pageSize: PAGE,
    items: rows.map((u) => ({ id: u.id, name: u.name, username: u.username, role: u.role, level: u.level, photoUrl: u.photoUrl, reputation: u.reputation, joined: u.createdAt.toISOString(), posts: u._count.posts, comments: u._count.comments })),
  };
});
