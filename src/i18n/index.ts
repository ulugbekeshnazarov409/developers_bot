"use client";
import { useCallback } from "react";
import { useApp } from "@/store/app-store";
import { en } from "./en";
import { ru } from "./ru";
import { uz, type Dict } from "./uz";

export type Lang = "uz" | "en" | "ru";
export type Key = keyof Dict;
export const LANGS: { id: Lang; label: string }[] = [
  { id: "uz", label: "O'zbekcha" }, { id: "en", label: "English" }, { id: "ru", label: "Русский" },
];

const DICTS: Record<Lang, Dict> = { uz, en, ru };
export const isLang = (v: unknown): v is Lang => v === "uz" || v === "en" || v === "ru";

export function translate(lang: string, key: Key, vars?: Record<string, string | number>) {
  const dict = DICTS[isLang(lang) ? lang : "uz"];
  const s = dict[key] ?? uz[key];
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : s;
}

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
