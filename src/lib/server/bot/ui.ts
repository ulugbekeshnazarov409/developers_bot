import { appUrl, botUsername } from "../bot-api";
import { s, type Lang } from "./strings";

export type Btn = { text: string; callback_data?: string; url?: string; web_app?: { url: string } };
export type Screen = { text: string; kb: Btn[][] };

/** HTML-escape user-supplied text for Telegram's HTML parse mode. */
export const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const cut = (v: string, n: number) => (v.length > n ? `${v.slice(0, n - 1).trimEnd()}…` : v);

/** Markdown → readable plain text for a chat snippet. */
export const snippet = (md: string, n = 260) =>
  cut(md.replace(/```[\s\S]*?```/g, " ⟨code⟩ ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^\s*(?:[-*>]|\d+\.|#+)\s+/gm, "").replace(/[*`_~|]/g, "").replace(/\s+/g, " ").trim(), n);

export function ago(date: Date, lang: Lang) {
  const m = Math.max(1, Math.round((Date.now() - date.getTime()) / 60000));
  const u = { uz: ["daq", "soat", "kun"], en: ["m", "h", "d"], ru: ["мин", "ч", "дн"] }[lang];
  return m < 60 ? `${m} ${u[0]}` : m < 1440 ? `${Math.round(m / 60)} ${u[1]}` : `${Math.round(m / 1440)} ${u[2]}`;
}

export const fmtDate = (d: Date, lang: Lang) => d.toLocaleDateString(lang === "uz" ? "uz-UZ" : lang, { day: "numeric", month: "short" });

/** "Open in the Mini App" button: a real web_app button when we know our URL, else a t.me deep link. */
export function openBtn(lang: Lang, path = "", label = s(lang, "bOpen")): Btn {
  const base = appUrl();
  if (base) return { text: label, web_app: { url: base + path } };
  const start = path.replace(/^\//, "").replace("/", "_") || "feed";
  return { text: label, url: `https://t.me/${botUsername()}?startapp=${start}` };
}
export const deepBtn = (text: string, startapp: string): Btn => ({ text, url: `https://t.me/${botUsername()}?startapp=${startapp}` });
export const cb = (text: string, data: string): Btn => ({ text, callback_data: data });
export const menuRow = (lang: Lang): Btn[] => [cb(s(lang, "bMenu"), "h")];

/** Persistent bottom keyboard: the app launcher + the main sections. */
export function replyKeyboard(lang: Lang) {
  const base = appUrl();
  const rows: unknown[][] = [];
  if (base) rows.push([{ text: s(lang, "bApp"), web_app: { url: base } }]);
  rows.push([{ text: s(lang, "bFeed") }, { text: s(lang, "bChannels") }], [{ text: s(lang, "bEvents") }, { text: s(lang, "bNearby") }], [{ text: s(lang, "bProfile") }, { text: s(lang, "bSettings") }]);
  return { keyboard: rows, resize_keyboard: true, is_persistent: true };
}
