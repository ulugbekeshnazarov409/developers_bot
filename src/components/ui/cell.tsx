"use client";
import * as React from "react";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

/** Telegram-style grouped list section. */
export function Section({ title, footer, className, children }: { title?: string; footer?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={className}>
      {title && <h2 className="px-4 pb-1.5 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">{title}</h2>}
      <div className="card-surface overflow-hidden rounded-2xl [&>*+*]:border-t [&>*+*]:border-border/70">{children}</div>
      {footer && <p className="px-4 pt-1.5 text-[13px] text-muted-foreground">{footer}</p>}
    </section>
  );
}

type CellProps = {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  /** secondary value shown on the right (Telegram-settings style) */
  value?: string;
  chevron?: boolean;
  selected?: boolean;
  /** show check indicator (selectable cell) */
  selectable?: boolean;
  destructive?: boolean;
  onClick?: () => void;
  className?: string;
};

export function Cell({ icon, title, subtitle, trailing, value, chevron, selected, selectable, destructive, onClick, className }: CellProps) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      aria-pressed={selectable ? !!selected : undefined}
      onClick={onClick ? () => { if (selectable) haptic.selection(); else haptic.impact("light"); onClick(); } : undefined}
      className={cn(
        "flex w-full items-center gap-3.5 px-4 py-3 text-left outline-none transition-colors",
        onClick && "active:bg-secondary focus-visible:bg-secondary",
        className,
      )}
    >
      {icon && (
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-[10px] transition-colors", selected ? "bg-primary text-primary-foreground" : "bg-primary/12 text-primary", destructive && "bg-destructive/12 text-destructive")}>
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-[16px] leading-tight", destructive && "text-destructive")}>{title}</span>
        {subtitle && <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{subtitle}</span>}
      </span>
      {value && <span className="max-w-[45%] truncate text-[15px] text-muted-foreground">{value}</span>}
      {trailing}
      {chevron && <ChevronRight className="-mr-1 size-[18px] shrink-0 text-muted-foreground/60" />}
      {selectable && (
        <span className={cn("grid size-[22px] shrink-0 place-items-center rounded-full border-[1.5px] transition-all", selected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40")}>
          {selected && <Check className="size-3.5" strokeWidth={3.2} />}
        </span>
      )}
    </Comp>
  );
}

/** Row layout without its own button — compose it inside a DropdownMenu trigger etc. */
Cell.Row = function CellRow({ icon, title, value }: { icon?: React.ReactNode; title: string; value?: string }) {
  return (
    <>
      {icon && <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-primary/12 text-primary">{icon}</span>}
      <span className="min-w-0 flex-1 truncate text-[16px] leading-tight">{title}</span>
      {value && <span className="max-w-[45%] truncate text-[15px] text-muted-foreground">{value}</span>}
      <ChevronRight className="-mr-1 size-[18px] shrink-0 text-muted-foreground/60" />
    </>
  );
};
