"use client";
import { useState, type ReactElement, type ReactNode } from "react";
import { Popover as UiPopover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** shadcn Popover with a render-prop body (`close`) and optional controlled state. */
export function Popover({
  trigger, children, className, side = "top", align = "center", open: controlled, onOpenChange,
}: { trigger: ReactElement; children: ReactNode | ((close: () => void) => ReactNode); className?: string; side?: "top" | "bottom"; align?: "start" | "center" | "end"; open?: boolean; onOpenChange?: (o: boolean) => void }) {
  const [internal, setInternal] = useState(false);
  const open = controlled ?? internal;
  const set = (o: boolean) => { setInternal(o); onOpenChange?.(o); };
  return (
    <UiPopover open={open} onOpenChange={set}>
      <PopoverTrigger render={trigger} />
      <PopoverContent side={side} align={align} sideOffset={8} className={cn("w-auto p-0", className)}>
        {typeof children === "function" ? children(() => set(false)) : children}
      </PopoverContent>
    </UiPopover>
  );
}
