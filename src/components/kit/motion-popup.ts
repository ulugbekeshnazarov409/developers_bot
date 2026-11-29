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

export const popupSurface = "glass z-50 overflow-hidden rounded-lg p-1 text-popover-foreground outline-none";
export const itemBase = "flex w-full cursor-pointer select-none items-center gap-2.5 rounded-md px-2.5 py-2 text-[length:calc(0.875rem*var(--fs-scale))] outline-none transition-colors data-[highlighted]:bg-secondary data-[disabled]:pointer-events-none data-[disabled]:opacity-40";
