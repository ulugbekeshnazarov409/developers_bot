import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { HttpError, route } from "@/lib/server/http";
import { fetchGithub, verifyCode } from "@/lib/server/github";
import type { Prisma } from "@/generated/prisma/client";

/** Checks that the member's GitHub bio contains their code; the code can be removed from the bio afterwards. */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  if (!me.githubLogin) throw new HttpError(400, "no github linked");
  const { snap, bio } = await fetchGithub(me.githubLogin);
  const verified = (bio ?? "").includes(verifyCode(me.id, me.githubLogin));
  if (verified) {
    // one verified owner per GitHub account
    await db.user.updateMany({ where: { githubLogin: { equals: snap.login, mode: "insensitive" }, id: { not: me.id } }, data: { githubVerified: false } });
  }
  await db.user.update({ where: { id: me.id }, data: { githubVerified: verified || me.githubVerified, githubData: snap as unknown as Prisma.InputJsonValue, githubSyncedAt: new Date() } });
  return { verified: verified || me.githubVerified };
});
