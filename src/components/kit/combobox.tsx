"use client";
import { useMemo, useState } from "react";
import {
  Combobox as UiCombobox, ComboboxChip, ComboboxChips, ComboboxChipsInput, ComboboxContent, ComboboxEmpty, ComboboxInput,
  ComboboxItem, ComboboxList, ComboboxValue, useComboboxAnchor,
} from "@/components/ui/combobox";
import { haptic } from "@/lib/haptics";

export type ComboItem = { value: string; label: string; icon?: React.ReactNode; hint?: string };

/** Searchable single-select over shadcn Combobox. */
export function Combobox({ items, value, onValueChange, placeholder, empty = "—", "aria-label": ariaLabel }: {
  items: ComboItem[]; value: string; onValueChange: (v: string) => void; placeholder?: string; empty?: string; "aria-label"?: string;
}) {
  const objs = useMemo(() => items.map((i) => ({ value: i.value, label: i.label })), [items]);
  const selected = objs.find((o) => o.value === value) ?? null;
  return (
    <UiCombobox autoHighlight items={objs} value={selected} onValueChange={(v) => { if (v) { haptic.selection(); onValueChange(v.value); } }}>
      <ComboboxInput aria-label={ariaLabel} placeholder={placeholder} className="w-full" onFocus={(e) => e.currentTarget.select()} />
      <ComboboxContent className="z-[60]">
        <ComboboxEmpty>{empty}</ComboboxEmpty>
        <ComboboxList>
          {(o: { value: string; label: string }) => {
            const it = items.find((i) => i.value === o.value);
            return <ComboboxItem key={o.value} value={o}>{it?.icon}{o.label}</ComboboxItem>;
          }}
        </ComboboxList>
      </ComboboxContent>
    </UiCombobox>
  );
}

/** Multi-select with chips; typing a new value offers to create it (creatable tags). */
export function TagsCombobox({ suggestions, value, onValueChange, placeholder, max = 4, empty = "—", "aria-label": ariaLabel }: {
  suggestions: string[]; value: string[]; onValueChange: (v: string[]) => void; placeholder?: string; max?: number; empty?: string; "aria-label"?: string;
}) {
  const anchor = useComboboxAnchor();
  const [input, setInput] = useState("");
  const typed = input.trim().replace(/^#/, "").toLowerCase().replace(/[^\p{L}\p{N}_-]/gu, "");
  const items = useMemo(() => [...new Set([...value, ...suggestions, ...(typed ? [typed] : [])])], [value, suggestions, typed]);

  return (
    <UiCombobox
      multiple autoHighlight items={items} value={value} inputValue={input} onInputValueChange={setInput}
      onValueChange={(v: string[]) => { haptic.selection(); onValueChange(v.slice(0, max)); setInput(""); }}
    >
      <ComboboxChips ref={anchor} className="w-full">
        <ComboboxValue>
          {(v: string[]) => (
            <>
              {v.map((tag) => <ComboboxChip key={tag} aria-label={tag}>#{tag}</ComboboxChip>)}
              <ComboboxChipsInput aria-label={ariaLabel} disabled={v.length >= max} placeholder={v.length ? "" : placeholder} />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent anchor={anchor} className="z-[60]">
        <ComboboxEmpty>{empty}</ComboboxEmpty>
        <ComboboxList>
          {(tag: string) => (
            <ComboboxItem key={tag} value={tag}>
              <span className="flex-1">#{tag}</span>
              {tag === typed && !suggestions.includes(tag) && !value.includes(tag) && <span className="text-xs text-muted-foreground">+</span>}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </UiCombobox>
  );
}
