import { translate } from "@/i18n/translate";

export type AiMessage = { id: string; role: "user" | "assistant"; content: string };

/**
 * Provider boundary. The UI only knows this interface, so a real model (route handler streaming
 * from Anthropic/OpenAI/…) can be plugged in by returning a different provider from `getProvider()`.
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

export const getProvider = (): AiProvider => demoProvider;
