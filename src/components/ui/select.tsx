"use client";
import { useState } from "react";
import { Select as S } from "@base-ui/react/select";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import { itemBase, popupSurface } from "./motion-popup";

export type SelectItem = { value: string; label: string; icon?: React.ReactNode };

/** Single-select dropdown (Base UI Select) with an animated popup. */
export function Select({ items, value, onValueChange, placeholder, className, "aria-label": ariaLabel }: {
  items: SelectItem[]; value: string; onValueChange: (v: string) => void; placeholder?: string; className?: string; "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = items.find((i) => i.value === value);
  return (
    <S.Root value={value} onValueChange={(v) => { if (v != null) { haptic.selection(); onValueChange(String(v)); } }} open={open} onOpenChange={setOpen} items={items.map((i) => ({ value: i.value, label: i.label }))}>
      <S.Trigger aria-label={ariaLabel} className={cn("flex h-12 w-full items-center gap-2.5 rounded-xl bg-card px-4 text-left text-[length:calc(1.0rem*var(--fs-scale))] outline-none ring-1 ring-border transition-shadow focus-visible:ring-2 focus-visible:ring-primary data-[popup-open]:ring-2 data-[popup-open]:ring-primary", className)}>
        {current?.icon}
        <S.Value className="flex-1 truncate">{current?.label ?? <span className="text-muted-foreground">{placeholder}</span>}</S.Value>
        <S.Icon><ChevronsUpDown className="size-4 text-muted-foreground" /></S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Positioner sideOffset={6} alignItemWithTrigger={false} className="z-50 outline-none">
          <S.Popup className={cn(popupSurface, "max-h-72 w-[var(--anchor-width)] origin-[var(--transform-origin)] overflow-y-auto transition-[transform,opacity] duration-150 ease-out data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-90 data-[starting-style]:opacity-0")}>
            <S.List>
              {items.map((it) => (
                <S.Item key={it.value} value={it.value} className={itemBase}>
                  {it.icon && <span className="text-muted-foreground">{it.icon}</span>}
                  <S.ItemText className="flex-1">{it.label}</S.ItemText>
                  <S.ItemIndicator><Check className="size-4 text-primary" strokeWidth={3} /></S.ItemIndicator>
                </S.Item>
              ))}
            </S.List>
          </S.Popup>
        </S.Positioner>
      </S.Portal>
    </S.Root>
  );
}
