"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { applyTelegramTheme, applyTelegramViewport, getTg, isInTelegram, type TgUser, type TgWebApp } from "@/lib/telegram";

type Ctx = { tg?: TgWebApp; inTelegram: boolean; user?: TgUser; verified: boolean | null };
const TelegramContext = createContext<Ctx>({ inTelegram: false, verified: null });
export const useTelegram = () => useContext(TelegramContext);

export function TelegramProvider({ children }: { children: React.ReactNode }) {
  const [ctx, setCtx] = useState<Ctx>({ inTelegram: false, verified: null });

  useEffect(() => {
    const tg = getTg();
    if (!tg) {
      // Plain browser: follow the OS colour scheme.
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const sync = () => document.documentElement.classList.toggle("dark", mq.matches);
      sync();
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }

    const inTelegram = isInTelegram();
    tg.ready();
    tg.expand();
    tg.disableVerticalSwipes?.(); // keep chat scrolling from collapsing the app
    document.documentElement.toggleAttribute("data-tg", inTelegram);

    const theme = () => applyTelegramTheme(tg);
    const viewport = () => applyTelegramViewport(tg);
    theme(); viewport();
    const events: [string, () => void][] = [
      ["themeChanged", theme], ["viewportChanged", viewport],
      ["safeAreaChanged", viewport], ["contentSafeAreaChanged", viewport],
    ];
    events.forEach(([e, cb]) => tg.onEvent(e, cb));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with an external system (Telegram SDK)
    setCtx({ tg, inTelegram, user: tg.initDataUnsafe.user, verified: null });

    // Server-side initData validation (HMAC). Never trust initDataUnsafe for auth.
    if (inTelegram) {
      fetch("/api/telegram/validate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ initData: tg.initData }) })
        .then((r) => setCtx((c) => ({ ...c, verified: r.ok })))
        .catch(() => setCtx((c) => ({ ...c, verified: false })));
    }
    return () => events.forEach(([e, cb]) => tg.offEvent(e, cb));
  }, []);

  const value = useMemo(() => ctx, [ctx]);
  return <TelegramContext.Provider value={value}>{children}</TelegramContext.Provider>;
}
