import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { fetchGithub, isStale, type GithubSnapshot } from "@/lib/server/github";
import type { Prisma } from "@/generated/prisma/client";

type P = { id: string };

/** A member's linked GitHub (cached snapshot, refreshed when older than 12 h; stale data beats an error). */
export const GET = route<P>(async (req, { id }) => {
  const me = await requireUser(req);
  const uid = id === "me" ? me.id : id;
  const u = await db.user.findUnique({ where: { id: uid }, select: { githubLogin: true, githubVerified: true, githubData: true, githubSyncedAt: true } });
  if (!u?.githubLogin) return { github: null };
  let data = u.githubData as GithubSnapshot | null;
  if (isStale(u.githubSyncedAt)) {
    try {
      data = (await fetchGithub(u.githubLogin)).snap;
      await db.user.update({ where: { id: uid }, data: { githubData: data as unknown as Prisma.InputJsonValue, githubSyncedAt: new Date() } });
    } catch { /* rate-limited / GitHub down → keep the cached snapshot */ }
  }
  return { github: data ? { ...data, verified: u.githubVerified } : null };
});
