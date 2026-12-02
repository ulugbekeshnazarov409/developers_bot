"use client";
import { useEffect, useState } from "react";

/**
 * Visible viewport (shrinks when the on-screen keyboard opens) plus the offset iOS adds when it scrolls the page.
 * Inside Telegram `--tg-vh` already tracks the keyboard; this covers mobile browsers that don't resize the layout.
 */
export function useVisualViewport() {
  const [vv, setVv] = useState<{ height: number; top: number } | null>(null);
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return;
    const read = () => setVv({ height: Math.round(v.height), top: Math.round(v.offsetTop) });
    read();
    v.addEventListener("resize", read); v.addEventListener("scroll", read);
    return () => { v.removeEventListener("resize", read); v.removeEventListener("scroll", read); };
  }, []);
  return vv;
}

const isEditable = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type !== "checkbox"));

/** True while a text field inside `node` has focus (the keyboard is up). Lets the footer compact itself. */
export function useTyping(node: HTMLElement | null) {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (!node) return;
    const on = (e: FocusEvent) => setTyping(isEditable(e.target));
    const off = () => setTyping(false);
    node.addEventListener("focusin", on); node.addEventListener("focusout", off);
    return () => { node.removeEventListener("focusin", on); node.removeEventListener("focusout", off); };
  }, [node]);
  return typing;
}
