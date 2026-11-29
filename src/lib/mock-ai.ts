import { translate, type Key } from "@/i18n";
import type { Profile } from "@/store/app-store";

export const SUGGESTION_KEYS = [1, 2, 3, 4].map((n) => ({ title: `sug${n}.t` as Key, prompt: `sug${n}.p` as Key }));

export function buildReply(prompt: string, p: Profile): string {
  return translate(p.language, "reply", {
    name: p.name || "friend",
    stack: p.stack.slice(0, 3).join(", ") || "TypeScript",
    q: prompt.slice(0, 60),
  });
}
