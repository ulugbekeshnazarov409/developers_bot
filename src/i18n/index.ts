"use client";
import { useCallback } from "react";
import { useApp } from "@/store/app-store";
import { isLang, translate, type Key, type Lang } from "./translate";
export { isLang, translate };
export type { Key, Lang };

export const LANGS: { id: Lang; label: string }[] = [
  { id: "uz", label: "O'zbekcha" }, { id: "en", label: "English" }, { id: "ru", label: "Русский" },
];

/** Non-hook translator for store/utility code (reads current language). */
export const tNow = (key: Key, vars?: Record<string, string | number>) => translate(useApp.getState().profile.language, key, vars);

export function useT() {
  const lang = useApp((s) => s.profile.language);
  const t = useCallback((key: Key, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);
  return { t, lang: (isLang(lang) ? lang : "uz") as Lang };
}

/** Localised channel name/description by id (falls back to the server value for custom channels). */
export function useChannelText() {
  const { t } = useT();
  const pick = (id: string, suffix: "n" | "d", fallback: string) => {
    const k = `chan.${id}.${suffix}` as Key;
    const v = t(k);
    return v === k ? fallback : v;
  };
  return { name: (id: string, fb: string) => pick(id, "n", fb), desc: (id: string, fb: string) => pick(id, "d", fb) };
}
