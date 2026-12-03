"use client";
import { useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { TECH_CATEGORIES, toggleItem } from "@/lib/onboarding-data";
import { haptic } from "@/lib/haptics";
import { useT, type Key } from "@/i18n";
import { cn } from "@/lib/utils";
import { StepHeading } from "./shared";

const chipCls = "h-9 rounded-pill border border-border-strong bg-transparent px-3.5 text-[length:calc(0.875rem*var(--fs-scale))] font-medium text-foreground transition-colors hover:bg-fill-hover data-[pressed]:border-white! data-[pressed]:bg-white! data-[pressed]:text-black! data-[pressed]:hover:bg-white/90!";

function Chip({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return <Toggle pressed={on} onPressedChange={() => { haptic.selection(); onToggle(); }} className={chipCls}>{label}</Toggle>;
}

export function StepTech({ stack, onChange }: { stack: string[]; onChange: (next: string[]) => void }) {
  const { t } = useT();
  const [q, setQ] = useState("");
  const query = q.trim();
  const needle = query.toLowerCase();
  const has = (v: string) => stack.some((x) => x.toLowerCase() === v.toLowerCase());

  const groups = (() => {
    const known = new Set(TECH_CATEGORIES.flatMap((c) => c.items.map((i) => i.toLowerCase())));
    const gs = TECH_CATEGORIES.map((c) => ({ id: c.id, label: t(`ob.cat.${c.id}` as Key), items: c.items.filter((i) => !needle || i.toLowerCase().includes(needle)) }));
    // Technologies the user added themselves (or restored from a profile) that aren't in the catalogue.
    const custom = stack.filter((s) => !known.has(s.toLowerCase()) && (!needle || s.toLowerCase().includes(needle)));
    if (custom.length) gs.push({ id: "custom", label: "+", items: custom });
    return gs.filter((g) => g.items.length);
  })();

  const exists = TECH_CATEGORIES.some((c) => c.items.some((i) => i.toLowerCase() === needle)) || has(query);
  const canAdd = query.length >= 1 && query.length <= 30 && !exists;
  const add = () => { haptic.selection(); onChange(toggleItem(stack, query)); setQ(""); };

  return (
    <div>
      <StepHeading title={t("ob.tech.title")} sub={t("ob.tech.sub")} />
      <div className="sticky top-0 z-10 -mx-4 bg-background/95 px-4 pb-3 pt-1 backdrop-blur">
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-text-3" />
          <Input type="search" enterKeyHint="search" aria-label={t("ob.tech.search")} placeholder={t("ob.tech.search")} value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && canAdd) { e.preventDefault(); add(); } }}
            className="h-11 bg-surface pl-10! pr-10! text-base" />
          {q && <button type="button" aria-label={t("ob.tech.clear")} onClick={() => setQ("")} className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-pill text-text-2 hover:text-foreground"><X className="size-4" /></button>}
        </div>
        <div className="mt-2.5 flex h-6 items-center justify-between px-0.5">
          <p aria-live="polite" className="t-meta">{t("ob.tech.count", { n: stack.length })}</p>
          {stack.length > 0 && <Button variant="ghost" size="sm" className="-mr-2 h-6 px-2 text-text-2" onClick={() => onChange([])}>{t("ob.tech.clear")}</Button>}
        </div>
      </div>

      <div className="space-y-6 pb-4 pt-2">
        {canAdd && (
          <Button variant="outline" onClick={add} className="h-9 rounded-pill border-dashed px-3.5"><Plus className="size-4" />{query}</Button>
        )}
        {groups.map((g) => (
          <section key={g.id} aria-label={g.label}>
            {g.id !== "custom" && <h2 className="t-overline mb-2.5 px-0.5">{g.label}</h2>}
            <div className={cn("flex flex-wrap gap-2")}>
              {g.items.map((i) => <Chip key={i} label={i} on={has(i)} onToggle={() => onChange(toggleItem(stack, i))} />)}
            </div>
          </section>
        ))}
        {!groups.length && !canAdd && <p className="px-0.5 text-text-2">{t("ob.tech.none", { q: query })}</p>}
      </div>
    </div>
  );
}
