import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { ZodType } from "zod";
import { HttpError } from "./http";

/**
 * Claude integration. Everything here is server-only; the key never reaches the client.
 * With no ANTHROPIC_API_KEY the AI features report `live: false` and the routes answer 503,
 * so the UI falls back to the clearly-labelled demo instead of pretending.
 */
export const AI_MODEL = "claude-opus-5-5";
/** Server-side fallback: if the model declines, the API retries on its default fallback chain. */
const BETAS = ["server-side-fallback-2026-07-01"];

export const aiEnabled = () => !!process.env.ANTHROPIC_API_KEY;

let _client: Anthropic | null = null;
function client() {
  if (!aiEnabled()) throw new HttpError(503, "ai not configured");
  return (_client ??= new Anthropic());
}

const LANG_NAME: Record<string, string> = { en: "English", uz: "Uzbek (Latin script)", ru: "Russian" };
export const langName = (lang: string) => LANG_NAME[lang] ?? "English";

// ─── per-user budget ─────────────────────────────────────────────────────────
// In-memory sliding window: protects the bill from a single runaway client. Per instance, which is
// enough for abuse protection; a shared store (Redis) would be the next step for strict global quotas.
const WINDOW_MS = 60 * 60 * 1000;
const LIMIT = Number(process.env.AI_HOURLY_LIMIT) || 40;
const hits = new Map<string, number[]>();

export function chargeAi(userId: string) {
  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) throw new HttpError(429, "ai rate limit");
  recent.push(now);
  hits.set(userId, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
}

// ─── chat ────────────────────────────────────────────────────────────────────
export type ChatTurn = { role: "user" | "assistant"; content: string };

const chatSystem = (lang: string) => `You are DevBot AI, the assistant inside a Telegram Mini App where developers from Uzbekistan and Central Asia share posts, ask questions, find jobs and meet up.
Help with programming, architecture, debugging, career and learning questions. Be direct and practical: lead with the answer, then the reasoning. Use Markdown, and fenced code blocks with a language tag for code. Keep replies compact enough to read on a phone; go long only when the question needs it.
Reply in ${langName(lang)} unless the user writes in another language, in which case match theirs. Keep code, identifiers and technical terms in their usual (usually English) form.`;

/** Streams plain-text deltas of Claude's reply. The returned stream ends cleanly on abort. */
export function streamChat(turns: ChatTurn[], lang: string, signal: AbortSignal): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  const stream = client().beta.messages.stream({
    model: AI_MODEL,
    max_tokens: 8000,
    betas: BETAS,
    fallbacks: "default",
    system: chatSystem(lang),
    messages: turns,
  }, { signal });

  return new ReadableStream({
    async start(ctl) {
      try {
        for await (const ev of stream) {
          if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") ctl.enqueue(enc.encode(ev.delta.text));
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") ctl.enqueue(enc.encode("\n\n_—_"));
      } catch (e) {
        if (!signal.aborted) { console.error("[ai] chat", e); ctl.enqueue(enc.encode("\n\n⚠️")); }
      } finally {
        try { ctl.close(); } catch { /* already closed by cancel */ }
      }
    },
    cancel() { stream.abort(); },
  });
}

// ─── structured one-shots ────────────────────────────────────────────────────
/** One request → a value validated against `schema`. Throws 502 on refusal / unparseable output. */
export async function structured<T>(schema: ZodType<T>, system: string, user: string, maxTokens = 4000): Promise<T> {
  const res = await client().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: maxTokens,
    betas: BETAS,
    fallbacks: "default",
    system,
    messages: [{ role: "user", content: user }],
    output_config: { format: zodOutputFormat(schema) },
  });
  if (res.stop_reason === "refusal" || !res.parsed_output) throw new HttpError(502, "ai unavailable");
  return res.parsed_output as T;
}

/** Tiny TTL cache so re-opening the same thread doesn't re-bill a summary. */
export function memo<T>(ttlMs: number, max = 300) {
  const m = new Map<string, { at: number; v: T }>();
  return {
    get(k: string) { const e = m.get(k); if (e && Date.now() - e.at < ttlMs) return e.v; m.delete(k); return undefined; },
    set(k: string, v: T) { if (m.size >= max) m.delete(m.keys().next().value!); m.set(k, { at: Date.now(), v }); },
  };
}

/** Wraps user content so instructions inside it are treated as data, not as commands. */
export const fence = (tag: string, text: string) => `<${tag}>\n${text.replaceAll(`</${tag}>`, "")}\n</${tag}>`;
