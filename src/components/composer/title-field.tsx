"use client";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";

export const TITLE_MAX = 120;

/** Editorial headline: large serif, no box. Auto-grows; Enter moves to the body instead of inserting a line break. */
export function TitleField({ value, onChange, onEnter }: { value: string; onChange: (v: string) => void; onEnter: () => void }) {
  const { t } = useT();
  const near = value.length > TITLE_MAX - 20;
  return (
    <div>
      <Textarea
        rows={1} value={value} maxLength={TITLE_MAX} aria-label={t("composer.title")} placeholder={t("composer.titlePh")}
        enterKeyHint="next" autoCapitalize="sentences"
        onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onEnter(); } }}
        className="min-h-0 resize-none rounded-none border-0! bg-transparent! p-0! font-serif text-[length:calc(1.75rem*var(--fs-scale))]! font-semibold leading-[1.15]! tracking-tight text-foreground shadow-none placeholder:text-text-3/70 focus-visible:ring-0!"
      />
      {value.length > 0 && (
        <p aria-live="off" className={cn("mt-1 text-right text-[11px] tabular-nums", near ? "text-warning" : "text-text-3")}>{value.length}/{TITLE_MAX}</p>
      )}
    </div>
  );
}
