"use client";
import type { ReactElement, ReactNode } from "react";
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuLabel, ContextMenuSeparator, ContextMenuShortcut,
  ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu as UiDropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut,
  DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Check } from "@/components/icons";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

export type MenuEntry =
  | { type?: "item"; label: string; icon?: ReactNode; hint?: string; onSelect: () => void; destructive?: boolean; disabled?: boolean; checked?: boolean }
  | { type: "separator" }
  | { type: "label"; label: string }
  | { type: "submenu"; label: string; icon?: ReactNode; items: MenuEntry[] };

/** One primitive set per menu kind, so a declarative entry list renders as either a dropdown or a context menu. */
const KITS = {
  dropdown: { Item: DropdownMenuItem, Label: DropdownMenuLabel, Separator: DropdownMenuSeparator, Shortcut: DropdownMenuShortcut, Sub: DropdownMenuSub, SubTrigger: DropdownMenuSubTrigger, SubContent: DropdownMenuSubContent },
  context: { Item: ContextMenuItem, Label: ContextMenuLabel, Separator: ContextMenuSeparator, Shortcut: ContextMenuShortcut, Sub: ContextMenuSub, SubTrigger: ContextMenuSubTrigger, SubContent: ContextMenuSubContent },
} as const;

function Entries({ items, kind }: { items: MenuEntry[]; kind: keyof typeof KITS }) {
  const K = KITS[kind];
  return items.map((e, i) => {
    if (e.type === "separator") return <K.Separator key={i} />;
    if (e.type === "label") return <K.Label key={i}>{e.label}</K.Label>;
    if (e.type === "submenu") {
      return (
        <K.Sub key={i}>
          <K.SubTrigger>{e.icon}{e.label}</K.SubTrigger>
          <K.SubContent className="min-w-44"><Entries items={e.items} kind={kind} /></K.SubContent>
        </K.Sub>
      );
    }
    return (
      <K.Item key={i} disabled={e.disabled} variant={e.destructive ? "destructive" : "default"} onClick={() => { haptic.selection(); e.onSelect(); }}>
        {e.icon}
        <span className="flex-1">{e.label}</span>
        {e.checked && <Check className="text-primary" />}
        {e.hint && <K.Shortcut>{e.hint}</K.Shortcut>}
      </K.Item>
    );
  });
}

/** Declarative dropdown over shadcn DropdownMenu. `trigger` is rendered as the menu button. */
export function DropdownMenu({ trigger, items, align = "end", side = "bottom", contentClassName }: { trigger: ReactElement; items: MenuEntry[]; align?: "start" | "center" | "end"; side?: "top" | "bottom" | "left" | "right"; contentClassName?: string }) {
  return (
    <UiDropdownMenu onOpenChange={(o) => { if (o) haptic.impact("light"); }}>
      <DropdownMenuTrigger render={trigger} />
      <DropdownMenuContent align={align} side={side} sideOffset={6} className={cn("min-w-52", contentClassName)}>
        <Entries items={items} kind="dropdown" />
      </DropdownMenuContent>
    </UiDropdownMenu>
  );
}

/** Right-click / long-press menu over shadcn ContextMenu. */
export function ContextMenuArea({ items, children, className, disabled }: { items: MenuEntry[]; children: ReactNode; className?: string; disabled?: boolean }) {
  if (disabled) return <div className={className}>{children}</div>;
  return (
    <ContextMenu onOpenChange={(o) => { if (o) haptic.impact("medium"); }}>
      <ContextMenuTrigger className={className}>{children}</ContextMenuTrigger>
      <ContextMenuContent className="min-w-56"><Entries items={items} kind="context" /></ContextMenuContent>
    </ContextMenu>
  );
}
