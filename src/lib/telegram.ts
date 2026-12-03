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
  openLink?(url: string, opts?: { try_instant_view?: boolean }): void;
  enableClosingConfirmation?(): void;
  disableClosingConfirmation?(): void;
  showPopup?(p: { title?: string; message: string; buttons?: { id?: string; type?: "default" | "ok" | "close" | "cancel" | "destructive"; text?: string }[] }, cb?: (buttonId?: string) => void): void;
  showAlert?(message: string, cb?: () => void): void;
  showConfirm?(message: string, cb?: (ok: boolean) => void): void;
  requestWriteAccess?(cb?: (granted: boolean) => void): void;
  /** Bot API 6.9+: asks the user to share their own contact with the bot (the number arrives via the bot webhook). */
  requestContact?(cb?: (shared: boolean) => void): void;
  /** Bot API 8.0+ */
  LocationManager?: {
    isInited: boolean; isLocationAvailable: boolean; isAccessRequested: boolean; isAccessGranted: boolean;
    init(cb?: () => void): void;
    getLocation(cb: (data: { latitude: number; longitude: number } | null) => void): void;
    openSettings(): void;
  };
  /** Bot API 6.4+: native QR scanner. Return true from the callback to close the popup. */
  showScanQrPopup?(p: { text?: string }, cb?: (text: string) => boolean | void): void;
  closeScanQrPopup?(): void;
  addToHomeScreen?(): void;
  /** Bot API 7.8+: opens the native story editor with `media_url` (public https image/video). `widget_link` is Premium-only. */
  shareToStory?(mediaUrl: string, p?: { text?: string; widget_link?: { url: string; name?: string } }): void;
  /** Bot API 8.0+ */
  isFullscreen?: boolean;
  requestFullscreen?(): void;
  exitFullscreen?(): void;
  /** Bot API 6.1+: Telegram Stars / payments. `status`: paid | cancelled | failed | pending */
  openInvoice?(url: string, cb?: (status: string) => void): void;
  checkHomeScreenStatus?(cb?: (status: "unsupported" | "unknown" | "added" | "missed") => void): void;
  CloudStorage?: {
    getItem(key: string, cb: (err: unknown, value?: string) => void): void;
    setItem(key: string, value: string, cb?: (err: unknown, ok?: boolean) => void): void;
    removeItem(key: string, cb?: (err: unknown, ok?: boolean) => void): void;
  };
  SettingsButton?: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void };
  disableVerticalSwipes?(): void;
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
  // never taller than the WebView itself: in full-screen mode some clients report a height that ignores the
  // system bars, which pushed the tab bar off-screen
  const h = Math.min(tg.viewportHeight || window.innerHeight, window.innerHeight || tg.viewportHeight);
  root.style.setProperty("--tg-vh", `${h}px`);
  const s = tg.safeAreaInset, c = tg.contentSafeAreaInset;
  root.style.setProperty("--tg-safe-top", `${(s?.top ?? 0) + (c?.top ?? 0)}px`);
  root.style.setProperty("--tg-safe-bottom", `${(s?.bottom ?? 0) + (c?.bottom ?? 0)}px`);
}

const FULLSCREEN_KEY = "devbot-fullscreen";
/** Full-screen mode is opt-in, phones only (desktop Telegram would cover the whole monitor). */
export const canFullscreen = (tg = getTg()) => !!tg?.requestFullscreen && tg.isVersionAtLeast("8.0") && /^(android|ios)$/.test(tg.platform);
export const fullscreenPref = () => { try { return localStorage.getItem(FULLSCREEN_KEY) === "1"; } catch { return false; } };
export function setFullscreen(on: boolean, tg = getTg()) {
  try { localStorage.setItem(FULLSCREEN_KEY, on ? "1" : "0"); } catch { /* private mode */ }
  if (!tg || !canFullscreen(tg)) return;
  if (on && !tg.isFullscreen) tg.requestFullscreen?.();
  if (!on && tg.isFullscreen) tg.exitFullscreen?.();
}
