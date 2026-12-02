"use client";
import { Select as UiSelect, SelectContent, SelectItem as UiSelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

export type SelectItem = { value: string; label: string; icon?: React.ReactNode };

/** Declarative single-select over shadcn Select. */
export function Select({ items, value, onValueChange, placeholder, className, leading, "aria-label": ariaLabel }: {
  items: SelectItem[]; value: string; onValueChange: (v: string) => void; placeholder?: string; className?: string; "aria-label"?: string;
  /** shown before the value inside the trigger (e.g. the selected item's icon) */
  leading?: React.ReactNode;
}) {
  return (
    <UiSelect value={value} items={items.map((i) => ({ value: i.value, label: i.label }))} onValueChange={(v) => { if (v != null) { haptic.selection(); onValueChange(String(v)); } }}>
      <SelectTrigger aria-label={ariaLabel} className={cn("w-full", className)}>
        {leading}
        <SelectValue placeholder={placeholder} className="min-w-0 flex-1 truncate text-left" />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="max-h-72 min-w-52">
        {items.map((it) => <UiSelectItem key={it.value} value={it.value}>{it.icon}<span className="min-w-0 truncate">{it.label}</span></UiSelectItem>)}
      </SelectContent>
    </UiSelect>
  );
}
