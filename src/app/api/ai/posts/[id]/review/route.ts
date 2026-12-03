import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/server/auth";
import { chargeAi, fence, langName, memo, structured } from "@/lib/server/ai";
import { body, HttpError, route } from "@/lib/server/http";
import type { CodeReview } from "@/lib/types";

const out = z.object({
  verdict: z.string().describe("one or two sentences on overall quality"),
  issues: z.array(z.object({
    severity: z.enum(["high", "medium", "low"]),
    title: z.string().describe("short name of the problem"),
    detail: z.string().describe("why it matters and how to fix it, 1-3 sentences"),
  })).describe("concrete problems, most severe first, at most 6; empty if the code is fine"),
  improved: z.string().nullable().describe("a corrected version of the most important snippet as a fenced Markdown code block, or null"),
});
const cache = memo<CodeReview>(12 * 60 * 60 * 1000);
const CODE_RE = /```[^\n]*\n[\s\S]*?```/g;

/** Senior-style review of the code blocks in a post. */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireUser(req);
  const { lang } = await body(req, z.object({ lang: z.enum(["en", "uz", "ru"]).optional() }));
  const l = lang ?? me.language;
  const post = await db.post.findUnique({ where: { id }, select: { title: true, body: true, updatedAt: true } });
  if (!post) throw new HttpError(404, "post not found");
  const code = post.body.match(CODE_RE);
  if (!code) throw new HttpError(400, "no code in post");
  const key = `${id}:${post.updatedAt.getTime()}:${l}`;
  const hit = cache.get(key);
  if (hit) return hit;
  chargeAi(me.id);
  const r = await structured(out,
    `You are a senior engineer doing a code review. Look for real bugs, security problems, performance traps and unclear code — not style nitpicks. Be specific and kind. If the code is fine, say so and return no issues. Write prose in ${langName(l)}; keep code and identifiers as-is.`,
    `Post title: ${post.title}\n\nReview the code in this post:\n${fence("post", post.body.slice(0, 16000))}`, 6000);
  const v: CodeReview = { verdict: r.verdict, issues: r.issues.slice(0, 6), improved: r.improved };
  cache.set(key, v);
  return v;
});
