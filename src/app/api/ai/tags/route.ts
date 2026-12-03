import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { chargeAi, fence, structured } from "@/lib/server/ai";
import { body, route } from "@/lib/server/http";

const schema = z.object({ title: z.string().max(200), body: z.string().max(20000), known: z.array(z.string().max(24)).max(40).default([]) });
const out = z.object({ tags: z.array(z.string()).describe("3 to 5 tags, most relevant first") });

/** Suggests tags for a draft post, preferring tags the community already uses. */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  const d = await body(req, schema);
  if (d.title.trim().length + d.body.trim().length < 20) return { tags: [] };
  chargeAi(me.id);
  const r = await structured(out,
    `You tag posts on a developer community. Tags are lower-case, 1-24 characters, letters/digits and . + - _ only, no "#", no spaces (use "-"). Name concrete technologies, languages, frameworks or topics (e.g. react, postgresql, system-design, career). Prefer an existing community tag when one fits. Never invent unrelated tags.`,
    `Existing community tags: ${d.known.join(", ") || "(none)"}\n\nSuggest tags for this draft:\n${fence("draft", `# ${d.title}\n\n${d.body.slice(0, 8000)}`)}`,
    1000);
  const tags = [...new Set(r.tags.map((t) => t.trim().replace(/^#+/, "").toLowerCase().replace(/\s+/g, "-").replace(/[^\p{L}\p{N}_.+-]/gu, "").slice(0, 24)).filter(Boolean))].slice(0, 5);
  return { tags };
});
