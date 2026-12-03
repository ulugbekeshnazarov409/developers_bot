"use client";
import { Search, X } from "@/components/icons";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";

/** Filled, fully rounded-xs search input (Telegram style) with a built-in clear button. */
export function SearchField({ value, onChange, placeholder, className, autoFocus }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string; autoFocus?: boolean }) {
  const { t } = useT();
  return (
    <div className={cn("relative", className)}>
      <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
      <input
        type="search" enterKeyHint="search" autoFocus={autoFocus} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="h-11 w-full rounded-pill bg-muted/70 pl-11 pr-10 text-base outline-none transition-shadow placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring md:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button type="button" aria-label={t("search.clear")} onClick={() => onChange("")} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-pill text-muted-foreground outline-none active:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><X className="size-4" /></button>
      )}
    </div>
  );
}
