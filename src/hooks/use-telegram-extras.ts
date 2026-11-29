"use client";
import { useEffect } from "react";
import { useTelegram } from "@/components/telegram-provider";

/** Shows Telegram's native ⚙ Settings menu item and routes it to `onClick`. */
export function useSettingsButton(onClick: () => void) {
  const { tg, inTelegram } = useTelegram();
  useEffect(() => {
    const sb = tg?.SettingsButton;
    if (!inTelegram || !sb) return;
    sb.show(); sb.onClick(onClick);
    return () => { sb.offClick(onClick); sb.hide(); };
  }, [tg, inTelegram, onClick]);
}

/** Asks Telegram to confirm before the Mini App is closed while there is unsaved work. */
export function useClosingConfirmation(active: boolean) {
  const { tg, inTelegram } = useTelegram();
  useEffect(() => {
    if (!inTelegram || !tg || !active) return;
    tg.enableClosingConfirmation?.();
    return () => tg.disableClosingConfirmation?.();
  }, [tg, inTelegram, active]);
}
