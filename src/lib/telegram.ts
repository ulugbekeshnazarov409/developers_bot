/** Minimal typings for the Telegram WebApp SDK (https://core.telegram.org/bots/webapps). */
export type TgUser = { id: number; first_name: string; last_name?: string; username?: string; language_code?: string; photo_url?: string; is_premium?: boolean };
type Inset = { top: number; bottom: number; left: number; right: number };

export type TgWebApp = {
  initData: string;
  initDataUnsafe: { user?: TgUser; start_param?: string };
  version: string;
  platform: string;
  colorScheme: "light" | "dark";
  themeParams: Partial<Record<string, string>>;
  viewportHeight: number;
  viewportStableHeight: number;
  safeAreaInset?: Inset;
  contentSafeAreaInset?: Inset;
  ready(): void;
  expand(): void;
  close(): void;
  openTelegramLink?(url: string): void;
  disableVerticalSwipes?(): void;
  enableClosingConfirmation?(): void;
  isVersionAtLeast(v: string): boolean;
  setHeaderColor(c: string): void;
  setBackgroundColor(c: string): void;
  setBottomBarColor?(c: string): void;
  onEvent(e: string, cb: () => void): void;
  offEvent(e: string, cb: () => void): void;
  MainButton: {
    setParams(p: { text?: string; color?: string; text_color?: string; is_active?: boolean; is_visible?: boolean }): void;
    show(): void; hide(): void; enable(): void; disable(): void;
    showProgress(leaveActive?: boolean): void; hideProgress(): void;
    onClick(cb: () => void): void; offClick(cb: () => void): void;
  };
  BackButton: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void };
  HapticFeedback: {
    impactOccurred(s: "light" | "medium" | "heavy" | "rigid" | "soft"): void;
    notificationOccurred(t: "error" | "success" | "warning"): void;
    selectionChanged(): void;
  };
};

declare global {
  interface Window { Telegram?: { WebApp?: TgWebApp } }
}

export const getTg = (): TgWebApp | undefined => (typeof window === "undefined" ? undefined : window.Telegram?.WebApp);

/** True only when really opened inside Telegram (initData is empty in a plain browser). */
export const isInTelegram = () => !!getTg()?.initData;

export function applyTelegramViewport(tg: TgWebApp) {
  const root = document.documentElement;
  root.style.setProperty("--tg-vh", `${tg.viewportHeight}px`);
  const s = tg.safeAreaInset, c = tg.contentSafeAreaInset;
  root.style.setProperty("--tg-safe-top", `${(s?.top ?? 0) + (c?.top ?? 0)}px`);
  root.style.setProperty("--tg-safe-bottom", `${(s?.bottom ?? 0) + (c?.bottom ?? 0)}px`);
}
