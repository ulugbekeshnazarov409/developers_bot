import type { TgWebApp } from "@/lib/telegram";
import type { Prefs } from "@/lib/prefs-schema";

const TG_MAP: Record<string, string> = {
  bg_color: "--surface", secondary_bg_color: "--background", text_color: "--foreground",
  hint_color: "--text-2", section_separator_color: "--border", section_bg_color: "--surface",
};
const OVERRIDDEN = ["--surface", "--background", "--foreground", "--text-2", "--border", "--elevated", "--fill", "--tg-button"];

/**
 * Resolves the effective colour scheme and paints it.
 *  dark / light  – our palette
 *  system        – follow the OS
 *  telegram      – follow the Telegram client (palette + scheme); outside Telegram it behaves like "system"
 */
export function applyTheme(pref: Prefs["theme"], tg?: TgWebApp) {
  const root = document.documentElement;
  const osDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const inTg = !!tg?.initData;
  const useTg = pref === "telegram" && inTg;
  const dark = pref === "dark" || (pref === "light" ? false : useTg ? tg!.colorScheme === "dark" : osDark);

  OVERRIDDEN.forEach((v) => root.style.removeProperty(v));
  if (useTg) {
    for (const [k, v] of Object.entries(TG_MAP)) { const val = tg!.themeParams[k]; if (val) root.style.setProperty(v, val); }
    if (tg!.themeParams.section_bg_color) root.style.setProperty("--elevated", tg!.themeParams.section_bg_color);
    if (tg!.themeParams.button_color) root.style.setProperty("--tg-button", tg!.themeParams.button_color);
  }
  root.classList.toggle("dark", dark);

  if (tg) {
    try {
      const bg = getComputedStyle(root).getPropertyValue("--background").trim() || (dark ? "#09090b" : "#fafafa");
      tg.setHeaderColor(bg); tg.setBackgroundColor(bg); tg.setBottomBarColor?.(bg);
    } catch { /* older clients */ }
  }
}

/** Switches theme with a cross-fade (View Transitions API) when available and motion is allowed. */
export function transitionTheme(commit: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (doc.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && document.documentElement.dataset.motion === "full") doc.startViewTransition(commit);
  else commit();
}

export const ACCENTS: Record<string, string | null> = { neutral: null, blue: "#3b82f6", violet: "#8b5cf6", emerald: "#10b981", amber: "#f59e0b", rose: "#f43f5e" };

/** Readable foreground (black/white) for an arbitrary accent colour. */
export function onColor(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.42 ? "#09090b" : "#fafafa";
}
