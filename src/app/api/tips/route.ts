import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { body, HttpError, route } from "@/lib/server/http";
import { createTipInvoice } from "@/lib/server/tips";

const Body = z.object({ toId: z.string().min(1).max(40), postId: z.string().min(1).max(40).optional(), stars: z.number().int().min(1).max(2500) });

/** → { url } of a Telegram Stars invoice; the payment itself is recorded by the bot webhook. */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  const b = await body(req, Body);
  if (b.toId === me.id) throw new HttpError(400, "can't tip yourself");
  const to = await db.user.findUnique({ where: { id: b.toId }, select: { name: true } });
  if (!to) throw new HttpError(404, "not found");
  if (b.postId && !(await db.post.findFirst({ where: { id: b.postId, authorId: b.toId }, select: { id: true } }))) throw new HttpError(404, "post not found");
  const url = await createTipInvoice({ fromId: me.id, toId: b.toId, postId: b.postId, stars: b.stars, toName: to.name, lang: me.language });
  if (!url) throw new HttpError(502, "payments unavailable");
  return { url };
});
