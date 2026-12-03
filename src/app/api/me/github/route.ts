import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, route } from "@/lib/server/http";
import { fetchGithub, LOGIN_RE, verifyCode } from "@/lib/server/github";
import { Prisma } from "@/generated/prisma/client";

const Body = z.object({ login: z.string().trim().regex(LOGIN_RE) });

/** Own link state + the bio code to verify with. */
export const GET = route(async (req) => {
  const me = await requireUser(req);
  return { login: me.githubLogin, verified: me.githubVerified, code: me.githubLogin ? verifyCode(me.id, me.githubLogin) : null };
});

/** Link (or switch) a GitHub username. Public data only; verification is a separate step. */
export const PUT = route(async (req) => {
  const me = await requireUser(req);
  const { login } = await body(req, Body);
  const { snap } = await fetchGithub(login);
  const same = me.githubLogin?.toLowerCase() === snap.login.toLowerCase();
  await db.user.update({
    where: { id: me.id },
    data: { githubLogin: snap.login, githubVerified: same ? me.githubVerified : false, githubData: snap as unknown as Prisma.InputJsonValue, githubSyncedAt: new Date() },
  });
  return { login: snap.login, verified: same && me.githubVerified, code: verifyCode(me.id, snap.login) };
});

export const DELETE = route(async (req) => {
  const me = await requireUser(req);
  await db.user.update({ where: { id: me.id }, data: { githubLogin: null, githubVerified: false, githubData: Prisma.DbNull, githubSyncedAt: null } });
  return { ok: true };
});
