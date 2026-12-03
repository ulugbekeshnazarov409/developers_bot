import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { chargeAi, streamChat } from "@/lib/server/ai";
import { body, route } from "@/lib/server/http";

const schema = z.object({
  lang: z.enum(["en", "uz", "ru"]).optional(),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(12000) })).min(1).max(40)
    .refine((m) => m[m.length - 1].role === "user", "last message must be from the user"),
});

/** Streams Claude's reply as text/plain chunks. 503 when no API key is configured (client shows the demo). */
export const POST = route(async (req) => {
  const me = await requireUser(req);
  const { messages, lang } = await body(req, schema);
  chargeAi(me.id);
  // Drop empty assistant turns (e.g. a stopped reply) and merge consecutive same-role turns — the API requires alternation.
  const turns: { role: "user" | "assistant"; content: string }[] = [];
  for (const m of messages) {
    const last = turns[turns.length - 1];
    if (last?.role === m.role) last.content += `\n\n${m.content}`;
    else turns.push({ ...m });
  }
  while (turns[0]?.role === "assistant") turns.shift();
  return new Response(streamChat(turns, lang ?? me.language, req.signal), {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" },
  });
});
