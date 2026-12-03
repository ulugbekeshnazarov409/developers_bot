"use client";
import { useId } from "react";
import { motion } from "motion/react";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

type Item = { id: string; label: string };

/**
 * Telegram-style floating switch: a rounded-xs pill that hovers over the feed (For you / Following).
 * Opaque surface (no backdrop blur — costly in Android WebView), so posts scrolling beneath never hurt legibility.
 * `value` may be outside `items` (e.g. a filter chip is active): then no segment is highlighted.
 */
export function FeedPill({ items, value, onChange, label, className }: { items: Item[]; value: string; onChange: (id: string) => void; label: string; className?: string }) {
  const lid = useId();
  return (
    <div role="tablist" aria-label={label} data-beam-edge className={cn("pointer-events-auto flex h-11 items-center rounded-pill border border-border bg-card p-1 shadow-lg shadow-black/10", className)}>
      {items.map((it) => {
        const on = it.id === value;
        return (
          <button
            key={it.id} role="tab" type="button" aria-selected={on}
            onClick={() => { if (!on) { haptic.selection(); onChange(it.id); } }}
            className={cn("relative h-9 rounded-pill px-5 text-[length:calc(0.9375rem*var(--fs-scale))] font-semibold outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring",
              on ? "text-primary" : "text-muted-foreground active:bg-muted")}
          >
            {on && <motion.span layoutId={`pill-${lid}`} transition={{ type: "spring", stiffness: 420, damping: 36, mass: 0.9 }} className="absolute inset-0 -z-0 rounded-pill bg-primary/12" />}
            <span className="relative">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
