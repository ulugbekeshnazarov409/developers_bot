"use client";
import { Select as UiSelect, SelectContent, SelectItem as UiSelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

export type SelectItem = { value: string; label: string; icon?: React.ReactNode };

/** Declarative single-select over shadcn Select. */
export function Select({ items, value, onValueChange, placeholder, className, "aria-label": ariaLabel }: {
  items: SelectItem[]; value: string; onValueChange: (v: string) => void; placeholder?: string; className?: string; "aria-label"?: string;
}) {
  return (
    <UiSelect value={value} items={items.map((i) => ({ value: i.value, label: i.label }))} onValueChange={(v) => { if (v != null) { haptic.selection(); onValueChange(String(v)); } }}>
      <SelectTrigger aria-label={ariaLabel} className={cn("w-full", className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {items.map((it) => <UiSelectItem key={it.value} value={it.value}>{it.icon}{it.label}</UiSelectItem>)}
      </SelectContent>
    </UiSelect>
  );
}
