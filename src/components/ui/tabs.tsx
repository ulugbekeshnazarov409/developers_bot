"use client";
import { Tabs as T } from "@base-ui/react/tabs";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

type Item = { id: string; label: React.ReactNode; aria?: string; count?: number };

/** Segmented control (spring-animated pill) built on Base UI Tabs. */
function TabsBar({ items, value, onChange, className, layoutId = "tabs-pill" }: { items: Item[]; value: string; onChange: (v: string) => void; className?: string; layoutId?: string }) {
  return (
    <T.Root value={value} onValueChange={(v) => { haptic.selection(); onChange(String(v)); }}>
      <T.List className={cn("relative grid rounded-md border border-border bg-secondary p-0.5", className)} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((it) => (
          <T.Tab key={it.id} value={it.id} aria-label={it.aria} className="relative z-10 rounded-[calc(var(--radius)*0.75)] px-3 py-1.5 text-[length:calc(0.8125rem*var(--fs-scale))] font-medium text-text-2 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring data-[active]:text-foreground">
            {value === it.id && <motion.span layoutId={layoutId} className="absolute inset-0 -z-10 rounded-[calc(var(--radius)*0.75)] border border-border bg-surface shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className="relative grid place-items-center">{it.label}</span>
          </T.Tab>
        ))}
      </T.List>
    </T.Root>
  );
}

/** Page-level tabs: text labels with an animated underline, horizontally scrollable. */
function UnderlineTabs({ items, value, onChange, className, layoutId = "u-tabs" }: { items: Item[]; value: string; onChange: (v: string) => void; className?: string; layoutId?: string }) {
  return (
    <T.Root value={value} onValueChange={(v) => { haptic.selection(); onChange(String(v)); }}>
      <T.List data-utabs className={cn("hairline-b relative flex gap-1 overflow-x-auto px-3 [scrollbar-width:none]", className)}>
        {items.map((it) => (
          <T.Tab key={it.id} value={it.id} aria-label={it.aria} className="relative shrink-0 whitespace-nowrap px-2.5 py-2.5 text-[length:calc(0.84375rem*var(--fs-scale))] font-medium text-text-2 outline-none transition-colors hover:text-foreground focus-visible:text-foreground data-[active]:text-foreground">
            <span className="flex items-center gap-1.5">{it.label}{it.count != null && <span className="text-[length:calc(0.6875rem*var(--fs-scale))] tabular-nums text-subtle">{it.count}</span>}</span>
            {value === it.id && <motion.span data-ul layoutId={layoutId} className="absolute inset-x-1.5 -bottom-px h-0.5 rounded-full bg-foreground" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
          </T.Tab>
        ))}
      </T.List>
    </T.Root>
  );
}
export { TabsBar, UnderlineTabs };
