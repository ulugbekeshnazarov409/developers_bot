"use client";
import { useEffect, useRef } from "react";
import { useTelegram } from "@/components/telegram-provider";

type MainButtonOpts = { text: string; onClick: () => void; disabled?: boolean; loading?: boolean; visible?: boolean };

/** Drives Telegram's native MainButton. Returns true when native (so the web fallback should not render). */
export function useMainButton({ text, onClick, disabled, loading, visible = true }: MainButtonOpts) {
  const { tg, inTelegram } = useTelegram();
  const cb = useRef(onClick);
  useEffect(() => { cb.current = onClick; });

  useEffect(() => {
    if (!tg || !inTelegram) return;
    const handler = () => cb.current();
    tg.MainButton.onClick(handler);
    return () => { tg.MainButton.offClick(handler); tg.MainButton.hide(); };
  }, [tg, inTelegram]);

  useEffect(() => {
    if (!tg || !inTelegram) return;
    tg.MainButton.setParams({ text, is_active: !disabled && !loading, is_visible: visible });
    if (loading) tg.MainButton.showProgress(); else tg.MainButton.hideProgress();
  }, [tg, inTelegram, text, disabled, loading, visible]);

  return inTelegram;
}

/** Drives Telegram's native BackButton. Pass null to hide. */
export function useBackButton(onClick: (() => void) | null) {
  const { tg, inTelegram } = useTelegram();
  useEffect(() => {
    if (!tg || !inTelegram || !onClick) return;
    tg.BackButton.onClick(onClick);
    tg.BackButton.show();
    return () => { tg.BackButton.offClick(onClick); tg.BackButton.hide(); };
  }, [tg, inTelegram, onClick]);
  return inTelegram;
}
