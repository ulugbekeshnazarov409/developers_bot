import { tNow } from "@/i18n";

export function timeAgo(ts: number): string {
  const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return tNow("time.now");
  const m = Math.floor(s / 60);
  if (m < 60) return tNow("time.min", { n: m });
  const h = Math.floor(m / 60);
  if (h < 24) return tNow("time.hour", { n: h });
  return tNow("time.day", { n: Math.floor(h / 24) });
}

const LOCALES = { uz: "uz-UZ", en: "en-US", ru: "ru-RU" } as const;
export function shortDate(ts: number, lang: keyof typeof LOCALES = "uz") {
  return new Intl.DateTimeFormat(LOCALES[lang], { day: "numeric", month: "short" }).format(new Date(ts));
}
