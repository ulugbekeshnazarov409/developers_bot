"use client";
import * as React from "react";
import { Check, ChevronRight } from "@/components/icons";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

/** Grouped settings list: a titled, bordered shadcn ItemGroup. */
export function Section({ title, footer, className, children }: { title?: string; footer?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={className}>
      {title && <h2 className="t-overline px-1 pb-2">{title}</h2>}
      <ItemGroup role="group" className="gap-0! overflow-hidden rounded-2xl border border-border bg-card [&>*+*]:border-t [&>*+*]:border-t-border">{children}</ItemGroup>
      {footer && <p className="t-meta px-1 pt-2">{footer}</p>}
    </section>
  );
}

type CellProps = {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  /** secondary value shown on the right */
  value?: string;
  chevron?: boolean;
  selected?: boolean;
  /** show check indicator (selectable cell) */
  selectable?: boolean;
  destructive?: boolean;
  onClick?: () => void;
  className?: string;
};

/** One settings row = shadcn Item (rendered as a button when interactive). */
export function Cell({ icon, title, subtitle, trailing, value, chevron, selected, selectable, destructive, onClick, className }: CellProps) {
  return (
    <Item
      render={onClick ? <button type="button" /> : undefined}
      aria-pressed={selectable ? !!selected : undefined}
      onClick={onClick ? () => { if (selectable) haptic.selection(); else haptic.impact("light"); onClick(); } : undefined}
      className={cn("flex-nowrap rounded-none border-0 px-4 py-3.5 text-left", onClick && "hover:bg-muted focus-visible:bg-muted focus-visible:ring-0", className)}
    >
      {icon && <ItemMedia variant="icon" className={cn(selected ? "text-foreground" : "text-muted-foreground", destructive && "text-destructive")}>{icon}</ItemMedia>}
      <ItemContent className="min-w-0 gap-0.5">
        <ItemTitle className={cn("text-[length:calc(0.9375rem*var(--fs-scale))] font-normal", destructive && "text-destructive")}>{title}</ItemTitle>
        {subtitle && <ItemDescription className="text-[length:calc(0.8125rem*var(--fs-scale))]">{subtitle}</ItemDescription>}
      </ItemContent>
      {(value || trailing || chevron || selectable) && (
        <ItemActions className="min-w-0 max-w-[50%]">
          {value && <span className="truncate text-[length:calc(0.875rem*var(--fs-scale))] text-muted-foreground">{value}</span>}
          {trailing}
          {chevron && <ChevronRight className="-mr-1 size-4 shrink-0 text-muted-foreground" />}
          {selectable && (
            <span className={cn("grid size-5 shrink-0 place-items-center rounded-pill border transition-colors", selected ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
              {selected && <Check className="size-3.5" />}
            </span>
          )}
        </ItemActions>
      )}
    </Item>
  );
}

/** Row layout without its own button — compose it inside a DropdownMenu trigger etc. */
Cell.Row = function CellRow({ icon, title, value }: { icon?: React.ReactNode; title: string; value?: string }) {
  return (
    <>
      {icon && <ItemMedia variant="icon" className="text-muted-foreground">{icon}</ItemMedia>}
      <span className="min-w-0 flex-1 truncate text-[length:calc(0.9375rem*var(--fs-scale))] leading-tight">{title}</span>
      {value && <span className="max-w-[45%] truncate text-[length:calc(0.875rem*var(--fs-scale))] text-muted-foreground">{value}</span>}
      <ChevronRight className="-mr-1 size-4 shrink-0 text-muted-foreground" />
    </>
  );
};
