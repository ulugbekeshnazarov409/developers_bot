"use client";
import { useMemo, useState } from "react";
import { Combobox as C } from "@base-ui/react/combobox";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import { useT } from "@/i18n";
import { itemBase, popupMotion, popupSurface } from "./motion-popup";

export type ComboItem = { value: string; label: string; icon?: React.ReactNode; hint?: string };

const fieldCls = "flex min-h-12 w-full items-center gap-2 rounded-xl bg-card px-3.5 py-1.5 ring-1 ring-border transition-shadow focus-within:ring-2 focus-within:ring-primary";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ListPopup({ open, empty, children }: { open: boolean; empty: string; children: React.ReactNode | ((item: any) => React.ReactNode) }) {
  return (
    <AnimatePresence>
      {open && (
        <C.Portal keepMounted>
          <C.Positioner sideOffset={8} className="z-[60] outline-none">
            <C.Popup className={cn(popupSurface, "max-h-64 w-[var(--anchor-width)] overflow-y-auto overscroll-contain")} render={<motion.div {...popupMotion} />}>
              <C.Empty className="px-3 py-3 text-[length:calc(0.875rem*var(--fs-scale))] text-muted-foreground empty:hidden">{empty}</C.Empty>
              <C.List>{children}</C.List>
            </C.Popup>
          </C.Positioner>
        </C.Portal>
      )}
    </AnimatePresence>
  );
}

/** Searchable single-select. */
export function Combobox({ items, value, onValueChange, placeholder, empty = "—", "aria-label": ariaLabel }: {
  items: ComboItem[]; value: string; onValueChange: (v: string) => void; placeholder?: string; empty?: string; "aria-label"?: string;
}) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const objs = useMemo(() => items.map((i) => ({ value: i.value, label: i.label })), [items]);
  const selected = objs.find((o) => o.value === value) ?? null;
  return (
    <C.Root autoHighlight items={objs} value={selected} onValueChange={(v) => { if (v) { haptic.selection(); onValueChange(v.value); } }} open={open} onOpenChange={setOpen}>
      <C.InputGroup className={fieldCls}>
        {items.find((i) => i.value === value)?.icon}
        <C.Input aria-label={ariaLabel} placeholder={placeholder} onFocus={(e) => e.currentTarget.select()} className="h-9 min-w-0 flex-1 bg-transparent text-[length:calc(1.0rem*var(--fs-scale))] outline-none placeholder:text-muted-foreground" />
        <C.Trigger aria-label={t("common.toggle")} className="grid size-8 place-items-center rounded-full text-muted-foreground active:bg-secondary"><ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} /></C.Trigger>
      </C.InputGroup>
      <ListPopup open={open} empty={empty}>
        {(o: { value: string; label: string }) => {
          const it = items.find((i) => i.value === o.value)!;
          return (
            <C.Item key={o.value} value={o} className={itemBase}>
              {it.icon && <span className="text-muted-foreground">{it.icon}</span>}
              <span className="flex-1">{o.label}</span>
              <C.ItemIndicator><Check className="size-4 text-primary" strokeWidth={3} /></C.ItemIndicator>
            </C.Item>
          );
        }}
      </ListPopup>
    </C.Root>
  );
}

/** Multi-select with chips; typing a new value offers to create it (creatable tags). */
export function TagsCombobox({ suggestions, value, onValueChange, placeholder, max = 4, empty = "—", "aria-label": ariaLabel }: {
  suggestions: string[]; value: string[]; onValueChange: (v: string[]) => void; placeholder?: string; max?: number; empty?: string; "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const typed = input.trim().replace(/^#/, "").toLowerCase().replace(/[^\p{L}\p{N}_-]/gu, "");
  const items = useMemo(() => [...new Set([...value, ...suggestions, ...(typed ? [typed] : [])])], [value, suggestions, typed]);

  return (
    <C.Root
      multiple autoHighlight items={items} value={value} inputValue={input} onInputValueChange={setInput} open={open} onOpenChange={setOpen}
      onValueChange={(v: string[]) => { haptic.selection(); onValueChange(v.slice(0, max)); setInput(""); }}
    >
      <C.InputGroup className={cn(fieldCls, "flex-wrap")}>
        <C.Value>
          {(v: string[]) => (
            <C.Chips className="flex w-full flex-wrap items-center gap-1.5">
              <AnimatePresence initial={false}>
                {v.map((tag) => (
                  <motion.span key={tag} layout initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ type: "spring", stiffness: 520, damping: 26 }}>
                    <C.Chip className="flex items-center gap-1 rounded-full bg-primary/12 py-1 pl-2.5 pr-1 text-[length:calc(0.875rem*var(--fs-scale))] font-medium text-primary outline-none data-[highlighted]:bg-primary data-[highlighted]:text-primary-foreground">
                      #{tag}
                      <C.ChipRemove aria-label={`Remove ${tag}`} className="grid size-5 place-items-center rounded-full hover:bg-primary/20"><X className="size-3" strokeWidth={3} /></C.ChipRemove>
                    </C.Chip>
                  </motion.span>
                ))}
              </AnimatePresence>
              <C.Input aria-label={ariaLabel} disabled={v.length >= max} placeholder={v.length ? "" : placeholder} className="h-9 min-w-24 flex-1 bg-transparent text-[length:calc(1.0rem*var(--fs-scale))] outline-none placeholder:text-muted-foreground" />
            </C.Chips>
          )}
        </C.Value>
      </C.InputGroup>
      <ListPopup open={open} empty={empty}>
        {(tag: string) => (
          <C.Item key={tag} value={tag} className={itemBase}>
            <span className="flex-1">#{tag}</span>
            {tag === typed && !suggestions.includes(tag) && !value.includes(tag) && <span className="text-[length:calc(0.75rem*var(--fs-scale))] text-muted-foreground">+</span>}
            <C.ItemIndicator><Check className="size-4 text-primary" strokeWidth={3} /></C.ItemIndicator>
          </C.Item>
        )}
      </ListPopup>
    </C.Root>
  );
}
