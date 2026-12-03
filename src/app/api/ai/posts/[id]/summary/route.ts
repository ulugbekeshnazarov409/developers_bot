import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { chargeAi, fence, langName, memo, structured } from "@/lib/server/ai";
import { body, HttpError, route } from "@/lib/server/http";
import type { ThreadSummary } from "@/lib/types";

const out = z.object({
  tldr: z.string().describe("one or two sentences: what the thread is about and where it landed"),
  points: z.array(z.string()).describe("2-5 key takeaways or distinct viewpoints, each one short sentence"),
  answer: z.string().nullable().describe("for a question: the best answer the thread reached, else null"),
});
const cache = memo<ThreadSummary>(6 * 60 * 60 * 1000);

/** TL;DR of a post and its discussion. Cached per (post, comment count, language). */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireUser(req);
  const { lang } = await body(req, z.object({ lang: z.enum(["en", "uz", "ru"]).optional() }));
  const l = lang ?? me.language;
  const post = await db.post.findUnique({
    where: { id },
    select: { title: true, body: true, kind: true, solvedCommentId: true, updatedAt: true, author: { select: { name: true } },
      comments: { orderBy: { createdAt: "asc" }, take: 120, select: { id: true, body: true, author: { select: { name: true } } } } },
  });
  if (!post) throw new HttpError(404, "post not found");
  const key = `${id}:${post.comments.length}:${post.updatedAt.getTime()}:${l}`;
  const hit = cache.get(key);
  if (hit) return hit;
  chargeAi(me.id);
  const thread = [
    `# ${post.title}\n(${post.kind}, by ${post.author.name})\n\n${post.body.slice(0, 12000)}`,
    ...post.comments.map((c) => `— ${c.author.name}${c.id === post.solvedCommentId ? " [accepted answer]" : ""}: ${c.body.slice(0, 1500)}`),
  ].join("\n\n");
  const r = await structured(out,
    `You summarise developer discussion threads for busy readers on a phone. Be faithful: only state what the thread says, attribute disagreements, never add your own claims. Write in ${langName(l)}; keep code identifiers as-is.`,
    `Summarise this thread:\n${fence("thread", thread)}`, 2000);
  const v: ThreadSummary = { tldr: r.tldr, points: r.points.slice(0, 5), answer: post.kind === "question" ? r.answer : null };
  cache.set(key, v);
  return v;
});
