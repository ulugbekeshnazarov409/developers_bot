"use client";
import { useState } from "react";
import { Hash, X } from "@/components/icons";
import { useT } from "@/i18n";
import { haptic } from "@/lib/haptics";

/** Mirrors the API's tag rule (lower-case, 1–24 chars) so nothing the server would reject can be added. */
export const normalizeTag = (raw: string) => raw.trim().replace(/^#+/, "").toLowerCase().replace(/[^\p{L}\p{N}_.+-]/gu, "").slice(0, 24);

/**
 * Inline tag field: chips and the input share one line (wraps when needed).
 * Enter / comma / space adds, Backspace on an empty field removes the last tag, X removes any tag.
 * Duplicates are ignored and the server's maximum is enforced. Popular tags are offered as one-tap chips.
 */
export function TagInput({ value, onChange, suggestions = [], max = 4 }: { value: string[]; onChange: (v: string[]) => void; suggestions?: string[]; max?: number }) {
  const { t } = useT();
  const [draft, setDraft] = useState("");
  const full = value.length >= max;

  const add = (raw: string) => {
    const tag = normalizeTag(raw);
    setDraft("");
    if (!tag || value.includes(tag) || full) return;
    haptic.selection();
    onChange([...value, tag]);
  };
  const remove = (tag: string) => { haptic.selection(); onChange(value.filter((x) => x !== tag)); };
  const offer = suggestions.filter((s) => !value.includes(s)).slice(0, 8);

  return (
    <div className="space-y-2.5">
      <div className="flex min-h-9 flex-wrap items-center gap-1.5">
        <Hash aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        {value.map((tag) => (
          <span key={tag} className="inline-flex h-7 items-center gap-0.5 rounded-md bg-muted pl-2 pr-0.5 font-mono text-xs">
            {tag}
            <button type="button" onClick={() => remove(tag)} aria-label={t("composer.tagRemove", { tag })} className="grid size-6 place-items-center rounded text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"><X className="size-3.5" /></button>
          </span>
        ))}
        {!full && (
          <input
            value={draft} enterKeyHint="done" aria-label={t("composer.tags")} maxLength={30}
            placeholder={value.length ? "" : t("composer.tagsPh")}
            onChange={(e) => { const v = e.target.value; if (/[,\s]$/.test(v)) add(v); else setDraft(v); }}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); add(draft); }
              else if (e.key === "Backspace" && !draft && value.length) remove(value[value.length - 1]);
            }}
            onBlur={() => draft && add(draft)}
            className="h-8 min-w-24 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        )}
        <span className="ml-auto shrink-0 text-xs tabular-nums text-muted-foreground">{value.length}/{max}</span>
      </div>
      {!full && offer.length > 0 && (
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4" aria-label={t("composer.tagsSuggested")}>
          {offer.map((s) => (
            <button key={s} type="button" onClick={() => add(s)} className="h-7 shrink-0 rounded-md border border-border px-2 font-mono text-xs text-muted-foreground outline-none transition-colors active:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">+{s}</button>
          ))}
        </div>
      )}
    </div>
  );
}
