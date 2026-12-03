"use client";
import { useId } from "react";
import { motion } from "motion/react";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { FLOAT_SURFACE } from "@/components/kit/floating";

type Item = { id: string; label: string };

/**
 * Telegram-style floating switch: a rounded-xs pill that hovers over the feed (For you / Following).
 * Opaque surface (no backdrop blur — costly in Android WebView), so posts scrolling beneath never hurt legibility.
 * `value` may be outside `items` (e.g. a filter chip is active): then no segment is highlighted.
 */
export function FeedPill({ items, value, onChange, label, className }: { items: Item[]; value: string; onChange: (id: string) => void; label: string; className?: string }) {
  const lid = useId();
  return (
    <div role="tablist" aria-label={label} data-beam-edge className={cn("pointer-events-auto flex h-12 items-center gap-0.5 rounded-pill p-1", FLOAT_SURFACE, className)}>
      {items.map((it) => {
        const on = it.id === value;
        return (
          <button
            key={it.id} role="tab" type="button" aria-selected={on}
            onClick={() => { if (!on) { haptic.selection(); onChange(it.id); } }}
            className={cn("relative h-10 rounded-pill px-5 text-[length:calc(1rem*var(--fs-scale))] font-semibold tracking-[-0.01em] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring",
              on ? "text-primary" : "text-muted-foreground hover:text-foreground active:bg-muted")}
          >
            {on && <motion.span layoutId={`pill-${lid}`} transition={{ type: "spring", stiffness: 420, damping: 36, mass: 0.9 }} className="absolute inset-0 -z-0 rounded-pill bg-primary/12" />}
            <span className="relative">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
