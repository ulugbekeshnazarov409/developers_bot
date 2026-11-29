import { en } from "./en";
import { ru } from "./ru";
import { uz, type Dict } from "./uz";

export type Lang = "uz" | "en" | "ru";
export type Key = keyof Dict;
const DICTS: Record<Lang, Dict> = { uz, en, ru };
export const isLang = (v: unknown): v is Lang => v === "uz" || v === "en" || v === "ru";

/** Pure translator (usable on the server, e.g. for Telegram bot messages). */
export function translate(lang: string, key: Key, vars?: Record<string, string | number>) {
  const dict = DICTS[isLang(lang) ? lang : "uz"];
  const s = dict[key] ?? uz[key] ?? (key as string);
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : s;
}
