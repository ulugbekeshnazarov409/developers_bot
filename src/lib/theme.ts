import type { TgWebApp } from "@/lib/telegram";
import type { ThemePref } from "@/store/app-store";

const TG_VARS = ["--tg-bg", "--tg-text", "--tg-hint", "--tg-link", "--tg-button", "--tg-button-text", "--tg-secondary-bg", "--tg-header-bg", "--tg-section-bg", "--tg-section-separator", "--tg-destructive", "--tg-accent"];
const MAP: Record<string, string> = {
  bg_color: "--tg-bg", text_color: "--tg-text", hint_color: "--tg-hint", link_color: "--tg-link", button_color: "--tg-button",
  button_text_color: "--tg-button-text", secondary_bg_color: "--tg-secondary-bg", header_bg_color: "--tg-header-bg",
  section_bg_color: "--tg-section-bg", section_separator_color: "--tg-section-separator", destructive_text_color: "--tg-destructive", accent_text_color: "--tg-accent",
};

/**
 * Resolves the effective scheme and paints it.
 * - "system": follow Telegram's own theme (colours + scheme), or the OS outside Telegram.
 * - "light" / "dark": force our palette; Telegram colour overrides are cleared so contrast stays correct.
 */
export function applyTheme(pref: ThemePref, tg?: TgWebApp) {
  const root = document.documentElement;
  const osDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = pref === "dark" || (pref === "system" && (tg?.initData ? tg.colorScheme === "dark" : osDark));

  TG_VARS.forEach((v) => root.style.removeProperty(v));
  if (pref === "system" && tg?.initData) {
    for (const [k, v] of Object.entries(MAP)) { const val = tg.themeParams[k]; if (val) root.style.setProperty(v, val); }
  }
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";

  if (tg) {
    try {
      const bg = pref === "system" ? "secondary_bg_color" : dark ? "#0f0f0f" : "#efeff4";
      tg.setHeaderColor(bg); tg.setBackgroundColor(bg); tg.setBottomBarColor?.(bg);
    } catch { /* older clients */ }
  }
}

/** Switches theme with a cross-fade (View Transitions API) when available and motion is allowed. */
export function transitionTheme(commit: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (doc.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) doc.startViewTransition(commit);
  else commit();
}
