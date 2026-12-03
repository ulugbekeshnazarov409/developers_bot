import { translate } from "@/i18n/translate";
import { ApiError, authHeaders } from "@/lib/api";

export type AiMessage = { id: string; role: "user" | "assistant"; content: string };

/**
 * Provider boundary. The UI only knows this interface: `liveProvider` streams Claude through our
 * `/api/ai/chat` route, `demoProvider` is the offline fallback when the server has no API key.
 * `stream` yields text deltas and must stop when `signal` aborts.
 */
export interface AiProvider {
  id: string;
  /** false → the UI shows the "demo mode" notice */
  live: boolean;
  stream(messages: AiMessage[], opts: { lang: string; signal?: AbortSignal }): AsyncIterable<string>;
}

/** Offline demo provider: echoes a clearly-labelled canned reply. It is NOT a language model. */
export const demoProvider: AiProvider = {
  id: "demo",
  live: false,
  async *stream(messages, { lang, signal }) {
    const last = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
    const full = translate(lang, "ai.reply", { q: last.slice(0, 80) });
    for (let i = 0; i < full.length; i += 4) {
      if (signal?.aborted) return;
      await new Promise((r) => setTimeout(r, 14));
      yield full.slice(i, i + 4);
    }
  },
};

/** Claude via the server. Keeps the last 40 non-empty turns; the server enforces the rest. */
export const liveProvider: AiProvider = {
  id: "claude",
  live: true,
  async *stream(messages, { lang, signal }) {
    const turns = messages.filter((m) => m.content.trim()).slice(-40).map(({ role, content }) => ({ role, content }));
    const res = await fetch("/api/ai/chat", {
      method: "POST", signal, body: JSON.stringify({ lang, messages: turns }),
      headers: authHeaders({ "content-type": "application/json" }),
    });
    if (!res.ok || !res.body) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new ApiError(res.status, err.error ?? res.statusText);
    }
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return;
        if (value) yield value;
      }
    } finally { reader.releaseLock(); }
  },
};

export const getProvider = (live: boolean): AiProvider => (live ? liveProvider : demoProvider);
