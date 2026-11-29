"use client";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toggle } from "@base-ui/react/toggle";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

type Item = { id: string; label: string };

/** iOS/Telegram-style segmented control (single select) built on Base UI ToggleGroup. */
export function Segmented({ items, value, onChange, className }: { items: Item[]; value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <ToggleGroup
      value={[value]}
      onValueChange={(v) => { if (v[0]) { haptic.selection(); onChange(v[0]); } }}
      className={cn("grid rounded-xl bg-primary/10 p-1", className)}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((it) => (
        <Toggle
          key={it.id}
          value={it.id}
          className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground outline-none transition-all data-[pressed]:bg-card data-[pressed]:text-foreground data-[pressed]:shadow-sm"
        >
          {it.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
