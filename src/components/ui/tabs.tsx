"use client";
import { Tabs as T } from "@base-ui/react/tabs";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

type Item = { id: string; label: React.ReactNode; aria?: string };

/** Segmented tabs with a spring-animated pill (shared layout) built on Base UI Tabs. */
function TabsBar({ items, value, onChange, className, layoutId = "tabs-pill" }: { items: Item[]; value: string; onChange: (v: string) => void; className?: string; layoutId?: string }) {
  return (
    <T.Root value={value} onValueChange={(v) => { haptic.selection(); onChange(String(v)); }}>
      <T.List className={cn("relative grid rounded-xl bg-primary/10 p-1", className)} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((it) => (
          <T.Tab key={it.id} value={it.id} aria-label={it.aria} className="relative z-10 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground outline-none transition-colors data-[active]:text-foreground data-[active]:font-semibold">
            {value === it.id && (
              <motion.span layoutId={layoutId} className="absolute inset-0 -z-10 rounded-lg bg-card shadow-sm dark:bg-white/15 dark:shadow-none" transition={{ type: "spring", stiffness: 500, damping: 36 }} />
            )}
            <span className="relative grid place-items-center">{it.label}</span>
          </T.Tab>
        ))}
      </T.List>
    </T.Root>
  );
}
export { TabsBar };
