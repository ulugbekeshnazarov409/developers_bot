"use client";
import { useState, type ReactElement, type ReactNode } from "react";
import { Popover as P } from "@base-ui/react/popover";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { popupMotion, popupSurface } from "./motion-popup";

/** Animated popover. Pass `open`/`onOpenChange` to control it from outside. */
export function Popover({
  trigger, children, className, side = "top", align = "center", open: controlled, onOpenChange,
}: { trigger: ReactElement; children: ReactNode | ((close: () => void) => ReactNode); className?: string; side?: "top" | "bottom"; align?: "start" | "center" | "end"; open?: boolean; onOpenChange?: (o: boolean) => void }) {
  const [internal, setInternal] = useState(false);
  const open = controlled ?? internal;
  const set = (o: boolean) => { setInternal(o); onOpenChange?.(o); };
  return (
    <P.Root open={open} onOpenChange={set}>
      <P.Trigger render={trigger} />
      <AnimatePresence>
        {open && (
          <P.Portal keepMounted>
            <P.Positioner sideOffset={10} side={side} align={align} collisionPadding={8} className="z-50 outline-none">
              <P.Popup className={cn(popupSurface, "p-0", className)} render={<motion.div {...popupMotion} initial={{ opacity: 0, scale: 0.9, y: side === "top" ? 8 : -8 }} />}>
                {typeof children === "function" ? children(() => set(false)) : children}
              </P.Popup>
            </P.Positioner>
          </P.Portal>
        )}
      </AnimatePresence>
    </P.Root>
  );
}
