"use client";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

type Item = { id: string; label: React.ReactNode; aria?: string; count?: number };
type Props = { items: Item[]; value: string; onChange: (v: string) => void; className?: string; /** equal-width triggers spanning the bar */ fill?: boolean; /** kept for call-site compatibility */ layoutId?: string };

/**
 * Segmented control: shadcn Tabs (default variant), equal-width segments, always full width of its container.
 * `className` sizes the *wrapper* (it is the flex/grid item); the list inside is a fixed-height full-width grid,
 * so a flex-basis passed by a parent can never turn into a height.
 */
function TabsBar({ items, value, onChange, className }: Props) {
  return (
    <Tabs value={value} onValueChange={(v) => { haptic.selection(); onChange(String(v)); }} className={cn("w-full min-w-0", className)}>
      <TabsList className="grid h-9 w-full" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((it) => (
          <TabsTrigger key={it.id} value={it.id} aria-label={it.aria} className="min-w-0 px-2 text-[length:calc(0.8125rem*var(--fs-scale))]">
            <span className="truncate">{it.label}</span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

/** Page tabs: shadcn Tabs (line variant), horizontally scrollable on narrow screens. */
function UnderlineTabs({ items, value, onChange, className, fill }: Props) {
  return (
    <Tabs value={value} onValueChange={(v) => { haptic.selection(); onChange(String(v)); }} className="hairline-b">
      <TabsList variant="line" className={cn("no-scrollbar h-11 w-full justify-start gap-1 overflow-x-auto rounded-none px-3 md:px-4", className)}>
        {items.map((it) => (
          <TabsTrigger key={it.id} value={it.id} aria-label={it.aria} className={cn("px-2.5 text-[length:calc(0.84375rem*var(--fs-scale))]", fill ? "flex-1 text-[length:calc(0.9375rem*var(--fs-scale))] font-semibold" : "flex-none")}>
            {it.label}
            {it.count != null && <span className="text-[length:calc(0.6875rem*var(--fs-scale))] tabular-nums text-subtle">{it.count}</span>}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

export { TabsBar, UnderlineTabs };
