"use client";
import * as React from "react";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

/** Telegram-style grouped list section. */
export function Section({ title, footer, className, children }: { title?: string; footer?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={className}>
      {title && <h2 className="t-overline px-1 pb-2">{title}</h2>}
      <div className="surface overflow-hidden rounded-lg [&>*+*]:border-t [&>*+*]:border-border">{children}</div>
      {footer && <p className="t-meta px-1 pt-2">{footer}</p>}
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
        "flex w-full items-center gap-3 px-3.5 py-2.5 text-left outline-none transition-colors",
        onClick && "hover:bg-secondary active:bg-secondary focus-visible:bg-secondary",
        className,
      )}
    >
      {icon && <span className={cn("grid size-5 shrink-0 place-items-center transition-colors", selected ? "text-foreground" : "text-text-2", destructive && "text-destructive")}>{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-[length:calc(1.0rem*var(--fs-scale))] leading-tight", destructive && "text-destructive")}>{title}</span>
        {subtitle && <span className="t-meta mt-0.5 block leading-snug">{subtitle}</span>}
      </span>
      {value && <span className="max-w-[45%] truncate text-[length:calc(0.875rem*var(--fs-scale))] text-text-2">{value}</span>}
      {trailing}
      {chevron && <ChevronRight className="-mr-1 size-[18px] shrink-0 text-muted-foreground/60" />}
      {selectable && (
        <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border transition-all", selected ? "border-primary bg-primary text-primary-foreground" : "border-border-strong")}>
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
      {icon && <span className="grid size-5 shrink-0 place-items-center text-text-2">{icon}</span>}
      <span className="min-w-0 flex-1 truncate text-[length:calc(0.9375rem*var(--fs-scale))] leading-tight">{title}</span>
      {value && <span className="max-w-[45%] truncate text-[length:calc(0.875rem*var(--fs-scale))] text-text-2">{value}</span>}
      <ChevronRight className="-mr-1 size-[18px] shrink-0 text-subtle" />
    </>
  );
};
