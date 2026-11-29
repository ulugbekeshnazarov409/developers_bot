"use client";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Search } from "@/components/icons";
import { cn } from "@/lib/utils";
import { ALL_EMOJI, EMOJI_CATEGORIES } from "@/lib/emoji-data";
import { haptic } from "@/lib/haptics";
import { useT } from "@/i18n";

const RECENT_KEY = "devbot-recent-emoji";
const readRecent = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); } catch { return []; } };

/** Emoji picker: search, category tabs, recents. Rendered inside a Popover. */
export function EmojiPicker({ onPick }: { onPick: (emoji: string) => void }) {
  const { t } = useT();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("smileys");
  const [recent, setRecent] = useState<string[]>(readRecent);

  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (needle) return ALL_EMOJI.filter(([, kw]) => kw.includes(needle)).map(([e]) => e);
    return (EMOJI_CATEGORIES.find((c) => c.id === cat)?.items ?? []).map(([e]) => e);
  }, [q, cat]);

  const pick = (e: string) => {
    haptic.selection();
    const next = [e, ...recent.filter((x) => x !== e)].slice(0, 16);
    setRecent(next);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* private mode */ }
    onPick(e);
  };

  return (
    <div className="w-[min(320px,calc(100vw-2rem))] p-2.5">
      <label className="flex h-10 items-center gap-2 rounded-xl bg-secondary px-3 text-muted-foreground">
        <Search className="size-4" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ed.emojiSearch")} className="h-full min-w-0 flex-1 bg-transparent text-[length:calc(0.9375rem*var(--fs-scale))] text-foreground outline-none placeholder:text-muted-foreground" />
      </label>
      {!q && (
        <div className="mt-2 flex justify-between">
          {EMOJI_CATEGORIES.map((c) => (
            <button key={c.id} onClick={() => { haptic.selection(); setCat(c.id); }} className={cn("relative grid size-9 place-items-center rounded-xl text-[length:calc(1.1875rem*var(--fs-scale))] transition-opacity", cat === c.id ? "opacity-100" : "opacity-50")}>
              {cat === c.id && <motion.span layoutId="emoji-cat" className="absolute inset-0 rounded-xl bg-primary/15" transition={{ type: "spring", stiffness: 500, damping: 34 }} />}
              <span className="relative">{c.icon}</span>
            </button>
          ))}
        </div>
      )}
      <div className="mt-2 max-h-52 overflow-y-auto overscroll-contain">
        {!q && recent.length > 0 && (
          <>
            <p className="px-1 pb-1 text-[length:calc(0.6875rem*var(--fs-scale))] font-medium uppercase tracking-wide text-muted-foreground">{t("ed.recent")}</p>
            <div className="mb-2 grid grid-cols-8 gap-0.5">{recent.map((e) => <EmojiBtn key={e} e={e} onPick={pick} />)}</div>
          </>
        )}
        <div className="grid grid-cols-8 gap-0.5">{items.map((e) => <EmojiBtn key={e} e={e} onPick={pick} />)}</div>
        {items.length === 0 && <p className="py-6 text-center text-[length:calc(0.8125rem*var(--fs-scale))] text-muted-foreground">—</p>}
      </div>
    </div>
  );
}

function EmojiBtn({ e, onPick }: { e: string; onPick: (e: string) => void }) {
  return (
    <motion.button type="button" whileTap={{ scale: 1.5 }} whileHover={{ scale: 1.2 }} onClick={() => onPick(e)} className="grid aspect-square place-items-center rounded-lg text-[length:calc(1.375rem*var(--fs-scale))] active:bg-secondary">
      {e}
    </motion.button>
  );
}
