import type { Transition } from "motion/react";

/** Shared spring + variants for every Base UI popup rendered through framer-motion. */
export const popupSpring: Transition = { type: "spring", stiffness: 520, damping: 34, mass: 0.7 };
export const popupMotion = {
  initial: { opacity: 0, scale: 0.9, y: -6 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.94, y: -4, transition: { duration: 0.12 } },
  transition: popupSpring,
  style: { transformOrigin: "var(--transform-origin)" },
} as const;

export const popupSurface = "glass z-50 overflow-hidden rounded-2xl p-1.5 text-popover-foreground outline-none";
export const itemBase = "flex w-full cursor-pointer select-none items-center gap-2.5 rounded-xl px-3 py-2.5 text-[15px] outline-none transition-colors data-[highlighted]:bg-primary/12 data-[highlighted]:text-primary data-[disabled]:pointer-events-none data-[disabled]:opacity-40";
