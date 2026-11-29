"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { applyTelegramViewport, getTg, isInTelegram, type TgUser, type TgWebApp } from "@/lib/telegram";
import { applyTheme } from "@/lib/theme";
import { isLang } from "@/i18n";
import { useApp } from "@/store/app-store";

type Ctx = { tg?: TgWebApp; inTelegram: boolean; user?: TgUser; verified: boolean | null };
const TelegramContext = createContext<Ctx>({ inTelegram: false, verified: null });
export const useTelegram = () => useContext(TelegramContext);

export function TelegramProvider({ children }: { children: React.ReactNode }) {
  const [ctx, setCtx] = useState<Ctx>({ inTelegram: false, verified: null });
  const theme = useApp((s) => s.theme);
  const language = useApp((s) => s.profile.language);
  useEffect(() => { document.documentElement.lang = language; }, [language]);

  // Boot: SDK handshake, viewport, language detection, server-side initData validation.
  useEffect(() => {
    const tg = getTg();
    const inTelegram = isInTelegram();

    // First launch: pick the UI language from Telegram / browser.
    const app = useApp.getState();
    if (!app.onboarded) {
      const code = (tg?.initDataUnsafe.user?.language_code ?? navigator.language ?? "uz").slice(0, 2);
      if (isLang(code)) app.setLanguage(code);
    }
    document.documentElement.lang = useApp.getState().profile.language;

    if (!tg) return;
    tg.ready();
    tg.expand();
    tg.disableVerticalSwipes?.();
    document.documentElement.toggleAttribute("data-tg", inTelegram);

    const viewport = () => applyTelegramViewport(tg);
    viewport();
    const events: [string, () => void][] = [["viewportChanged", viewport], ["safeAreaChanged", viewport], ["contentSafeAreaChanged", viewport]];
    events.forEach(([e, cb]) => tg.onEvent(e, cb));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with an external system (Telegram SDK)
    setCtx({ tg, inTelegram, user: tg.initDataUnsafe.user, verified: null });

    if (inTelegram) {
      fetch("/api/telegram/validate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ initData: tg.initData }) })
        .then((r) => setCtx((c) => ({ ...c, verified: r.ok })))
        .catch(() => setCtx((c) => ({ ...c, verified: false })));
    }
    return () => events.forEach(([e, cb]) => tg.offEvent(e, cb));
  }, []);

  // Theme: re-apply when the preference changes, Telegram's theme changes, or the OS scheme changes.
  useEffect(() => {
    const tg = getTg();
    const paint = () => applyTheme(theme, tg);
    paint();
    tg?.onEvent("themeChanged", paint);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", paint);
    return () => { tg?.offEvent("themeChanged", paint); mq.removeEventListener("change", paint); };
  }, [theme]);

  const value = useMemo(() => ctx, [ctx]);
  return <TelegramContext.Provider value={value}>{children}</TelegramContext.Provider>;
}
