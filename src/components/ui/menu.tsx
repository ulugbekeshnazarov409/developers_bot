"use client";
import { useState, type ReactElement, type ReactNode } from "react";
import { Menu } from "@base-ui/react/menu";
import { ContextMenu } from "@base-ui/react/context-menu";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import { itemBase, popupMotion, popupSurface } from "./motion-popup";

export type MenuEntry =
  | { type?: "item"; label: string; icon?: ReactNode; hint?: string; onSelect: () => void; destructive?: boolean; disabled?: boolean; checked?: boolean }
  | { type: "separator" }
  | { type: "label"; label: string }
  | { type: "submenu"; label: string; icon?: ReactNode; items: MenuEntry[] };

/** Renders a declarative item list; shared by DropdownMenu and ContextMenuArea. */
function Entries({ items }: { items: MenuEntry[] }) {
  return items.map((e, i) => {
    if (e.type === "separator") return <Menu.Separator key={i} className="mx-2 my-1 h-px bg-border" />;
    if (e.type === "label") return <div key={i} className="px-3 pb-1 pt-2 text-[length:calc(0.75rem*var(--fs-scale))] font-medium uppercase tracking-wide text-muted-foreground">{e.label}</div>;
    if (e.type === "submenu") {
      return (
        <Menu.SubmenuRoot key={i}>
          <Menu.SubmenuTrigger className={cn(itemBase, "data-[popup-open]:bg-primary/12")}>
            {e.icon && <span className="text-muted-foreground">{e.icon}</span>}
            <span className="flex-1 text-left">{e.label}</span>
            <ChevronRight className="size-4 text-muted-foreground" />
          </Menu.SubmenuTrigger>
          <Menu.Portal>
            <Menu.Positioner sideOffset={6} alignOffset={-6} className="z-[60] outline-none">
              <Menu.Popup className={cn(popupSurface, "min-w-44 origin-[var(--transform-origin)] transition-[transform,opacity] duration-150 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0")}>
                <Entries items={e.items} />
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.SubmenuRoot>
      );
    }
    return (
      <Menu.Item
        key={i} disabled={e.disabled}
        onClick={() => { haptic.selection(); e.onSelect(); }}
        className={cn(itemBase, e.destructive && "text-destructive data-[highlighted]:bg-destructive/12 data-[highlighted]:text-destructive")}
      >
        {e.icon && <span className={cn("shrink-0", e.destructive ? "" : "text-muted-foreground")}>{e.icon}</span>}
        <span className="flex-1 text-left">{e.label}</span>
        {e.checked && <Check className="size-4 text-primary" strokeWidth={3} />}
        {e.hint && <span className="text-[length:calc(0.75rem*var(--fs-scale))] text-muted-foreground">{e.hint}</span>}
      </Menu.Item>
    );
  });
}

/** Dropdown menu (framer-motion spring in/out). `trigger` is rendered as the menu button. */
export function DropdownMenu({ trigger, items, align = "end", side = "bottom" }: { trigger: ReactElement; items: MenuEntry[]; align?: "start" | "center" | "end"; side?: "top" | "bottom" | "left" | "right" }) {
  const [open, setOpen] = useState(false);
  return (
    <Menu.Root open={open} onOpenChange={(o) => { if (o) haptic.impact("light"); setOpen(o); }}>
      <Menu.Trigger render={trigger} />
      <AnimatePresence>
        {open && (
          <Menu.Portal keepMounted>
            <Menu.Positioner sideOffset={8} align={align} side={side} className="z-50 outline-none">
              <Menu.Popup className={cn(popupSurface, "min-w-52")} render={<motion.div {...popupMotion} />}>
                <Entries items={items} />
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        )}
      </AnimatePresence>
    </Menu.Root>
  );
}

/** Wraps children in an area that opens a menu on right-click / long-press (mobile). */
export function ContextMenuArea({ items, children, className, disabled }: { items: MenuEntry[]; children: ReactNode; className?: string; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <ContextMenu.Root open={open} onOpenChange={(o) => { if (o) haptic.impact("medium"); setOpen(o); }}>
      {disabled ? <div className={className}>{children}</div> : <ContextMenu.Trigger className={className}>{children}</ContextMenu.Trigger>}
      <AnimatePresence>
        {open && (
          <ContextMenu.Portal keepMounted>
            <ContextMenu.Positioner className="z-50 outline-none">
              <ContextMenu.Popup className={cn(popupSurface, "min-w-56")} render={<motion.div {...popupMotion} initial={{ opacity: 0, scale: 0.85 }} />}>
                <Entries items={items} />
              </ContextMenu.Popup>
            </ContextMenu.Positioner>
          </ContextMenu.Portal>
        )}
      </AnimatePresence>
    </ContextMenu.Root>
  );
}
