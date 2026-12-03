"use client";
import { useState, type ReactNode } from "react";
import { X } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n";
import { haptic } from "@/lib/haptics";

/** Mirrors the API's tag rule (lower-case, 1–24 chars) so nothing the server would reject can be added. */
export const normalizeTag = (raw: string) => raw.trim().replace(/^#+/, "").toLowerCase().replace(/[^\p{L}\p{N}_.+-]/gu, "").slice(0, 24);

/**
 * Tag field: type and press Enter (or comma/space) to add; Backspace on an empty field removes the last tag.
 * Duplicates are ignored and the server's maximum is enforced. Popular tags are offered as one-tap chips.
 */
export function TagInput({ value, onChange, suggestions = [], max = 4, extra }: { value: string[]; onChange: (v: string[]) => void; suggestions?: string[]; max?: number; /** leading item in the suggestion row (e.g. the AI button) */ extra?: ReactNode }) {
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
    <div className="space-y-2">
      {/* Inline composer: added tags are badges in the same wrapping row as the text field, no box around it. */}
      <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => (e.currentTarget.querySelector("input") as HTMLInputElement | null)?.focus()}>
        {value.map((tag) => (
          <Badge key={tag} variant="secondary" className="h-7 gap-1 rounded-md bg-primary/12 pr-1 font-mono text-xs text-primary">
            #{tag}
            <button type="button" onClick={(e) => { e.stopPropagation(); remove(tag); }} aria-label={t("composer.tagRemove", { tag })} className="grid size-5 place-items-center rounded-pill outline-none hover:bg-primary/20 focus-visible:ring-2 focus-visible:ring-ring"><X className="size-3" /></button>
          </Badge>
        ))}
        <Input
          value={draft} disabled={full} enterKeyHint="done" aria-label={t("composer.tags")} autoCapitalize="none" autoCorrect="off"
          placeholder={full ? t("composer.tagsFull", { n: max }) : value.length ? "" : t("composer.tagsPh")}
          onChange={(e) => { const v = e.target.value; if (/[,\s]$/.test(v)) add(v); else setDraft(v); }}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); add(draft); }
            else if (e.key === "Backspace" && !draft && value.length) remove(value[value.length - 1]);
          }}
          onBlur={() => draft && add(draft)}
          className="h-7 w-auto min-w-24 flex-1 rounded-none border-0! bg-transparent! px-0! py-0! text-sm shadow-none focus-visible:ring-0!"
        />
        <span className="ml-auto text-[11px] tabular-nums text-text-3">{value.length}/{max}</span>
      </div>
      {!full && (offer.length > 0 || extra) && (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto" aria-label={t("composer.tagsSuggested")}>
          {extra}
          {offer.map((s) => (
            <button key={s} type="button" onClick={() => add(s)} className="h-7 shrink-0 rounded-md bg-muted px-2.5 font-mono text-xs text-text-2 outline-none active:bg-muted focus-visible:ring-2 focus-visible:ring-ring">+ {s}</button>
          ))}
        </div>
      )}
    </div>
  );
}
