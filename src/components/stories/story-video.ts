"use client";

/**
 * One <video> element for the whole story session (moved between players as you swipe).
 * Mobile WebViews (Telegram on Android/iOS) only allow sound on an element that was started from a user gesture;
 * a fresh element per story would be muted again every time. Unlocking a single element once — on the tap that
 * opens the viewer — keeps sound on for every story after it.
 */
let el: HTMLVideoElement | null = null;
/** User's choice (or the browser's verdict) carried across stories and groups. */
export const storySound = { on: true };

export function storyVideo(): HTMLVideoElement {
  if (!el) {
    el = document.createElement("video");
    el.playsInline = true;
    el.preload = "auto";
    el.setAttribute("playsinline", "");
    el.setAttribute("webkit-playsinline", "");
    el.className = "absolute inset-0 size-full object-contain";
  }
  return el;
}

/** Call synchronously inside the tap that opens the viewer: unlocks audible playback for the shared element. */
export function primeStoryVideo() {
  const v = storyVideo();
  v.muted = !storySound.on;
  try { const p = v.play(); p?.catch(() => null); } catch { /* no source yet — the gesture still unlocks it */ }
}
