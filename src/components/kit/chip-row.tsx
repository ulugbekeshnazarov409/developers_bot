"use client";
import { useId } from "react";
import { motion } from "motion/react";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

type Item = { id: string; label: React.ReactNode; count?: number };

/**
 * Horizontally scrolling pill filters (Telegram style): one active chip, or none when `value` is outside `items`.
 * With `toggle`, tapping the active chip clears it (reports `""`).
 */
export function ChipRow({ items, value, onChange, label, toggle, className }: { items: Item[]; value: string; onChange: (id: string) => void; label?: string; toggle?: boolean; className?: string }) {
  const lid = useId();
  return (
    <div role="group" aria-label={label} className={cn("no-scrollbar flex gap-2 overflow-x-auto px-4 py-2.5", className)}>
      {items.map((c) => {
        const on = value === c.id;
        return (
          <button
            key={c.id} type="button" aria-pressed={on} data-beam-edge={on ? "fill" : undefined}
            onClick={() => { haptic.selection(); onChange(on && toggle ? "" : c.id); }}
            className={cn("relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-pill border px-4 text-[length:calc(0.875rem*var(--fs-scale))] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              on ? "border-transparent text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground active:bg-muted")}
          >
            {on && <motion.span layoutId={`chip-${lid}`} transition={{ type: "spring", stiffness: 420, damping: 36, mass: 0.9 }} className="absolute inset-[-1px] rounded-pill bg-primary" />}
            <span className="relative">{c.label}</span>
            {c.count != null && <span className={cn("relative text-xs tabular-nums", on ? "opacity-80" : "text-subtle")}>{c.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
