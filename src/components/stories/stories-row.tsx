"use client";
import { useEffect, useId, useState } from "react";
import { Plus } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/i18n";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { useCommunity } from "@/store/community-store";
import { useStories } from "@/store/story-store";
import { StoryEditor } from "./story-editor";

const VB = 64;
const R = 30.5;
const C = 2 * Math.PI * R;

/**
 * Telegram-style segmented ring: one arc per active story, clockwise from 12 o'clock.
 * Unviewed arcs carry the brand gradient; viewed arcs turn grey and thinner, so you can see at a glance
 * how many stories someone posted and how many you've already watched.
 */
function Ring({ stories, children }: { stories: { viewed: boolean }[] | null; children: React.ReactNode }) {
  const gid = useId();
  const n = stories?.length ?? 0;
  const step = n ? C / n : C;
  const gap = n > 1 ? Math.min(5, step * 0.35) : 0;
  const seg = step - gap;
  return (
    <span className="relative grid size-[3.75rem] place-items-center">
      {n > 0 && (
        <svg viewBox={`0 0 ${VB} ${VB}`} aria-hidden className="absolute inset-0 size-full -rotate-90 overflow-visible">
          <defs>
            {/* Telegram's story ring: blue (top-left) → teal (bottom-right). The svg is rotated −90°, so svg (right, top) = screen top-left. */}
            <linearGradient id={gid} x1={VB} y1="0" x2="0" y2={VB} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2aa3ef" /><stop offset="55%" stopColor="#25b3c6" /><stop offset="100%" stopColor="#2fbf9e" />
            </linearGradient>
          </defs>
          {stories!.map((st, i) => {
            const w = st.viewed ? 1.75 : 2.75;
            const cap = n > 1 ? w / 2 : 0; // round caps overhang the dash by half the stroke on each end
            const len = Math.max(0.01, seg - 2 * cap);
            return (
              <circle key={i} cx={VB / 2} cy={VB / 2} r={R} fill="none" strokeLinecap={n > 1 ? "round" : "butt"}
                stroke={st.viewed ? "var(--border-strong)" : `url(#${gid})`} strokeWidth={w}
                strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-(i * step + gap / 2 + cap)}
                className="transition-[stroke,stroke-width] duration-300" />
            );
          })}
        </svg>
      )}
      <span className="grid size-[calc(100%-9px)] place-items-center overflow-hidden rounded-full">{children}</span>
    </span>
  );
}

/** Instagram/Telegram-style strip above the feed tabs: your "add story" bubble first, then everyone with an active (24 h) story. */
export function StoriesRow({ className }: { className?: string }) {
  const { t } = useT();
  const me = useCommunity((s) => s.me);
  const { groups, load, open } = useStories();
  const [creating, setCreating] = useState(false);
  useEffect(() => { void load(); }, [load]);

  if (!me) return null;
  const mine = groups?.findIndex((g) => g.mine) ?? -1;
  const others = (groups ?? []).map((g, i) => ({ g, i })).filter((x) => !x.g.mine);
  const create = () => { haptic.selection(); setCreating(true); };

  return (
    <div className={cn("no-scrollbar flex gap-3.5 overflow-x-auto px-4 pb-1 pt-2", className)} role="list" aria-label={t("story.title")}>
      <div role="listitem" className="relative flex w-[3.75rem] shrink-0 flex-col items-center gap-1">
        <button type="button" aria-label={mine >= 0 ? t("story.view") : t("story.add")}
          onClick={() => { if (mine >= 0) { haptic.selection(); open(mine); } else create(); }}
          className="rounded-full outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring active:scale-95">
          <Ring stories={mine >= 0 ? groups![mine].stories : null}><Avatar name={me.name} id={me.id} src={me.photoUrl ?? undefined} className="size-full" /></Ring>
        </button>
        <button type="button" aria-label={t("story.add")} onClick={create}
          className="absolute right-0 top-9 grid size-5 place-items-center rounded-full border-2 border-background bg-primary text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Plus className="size-3" />
        </button>
        <span className="w-full truncate text-center text-[11px] text-muted-foreground">{t("story.yours")}</span>
      </div>
      {!groups && Array.from({ length: 4 }, (_, i) => <div key={i} className="flex w-[3.75rem] shrink-0 flex-col items-center gap-1"><Skeleton className="size-[3.75rem] rounded-full" /><Skeleton className="h-2.5 w-10" /></div>)}
      {others.map(({ g, i }) => (
        <div key={g.author.id} role="listitem" className="flex w-[3.75rem] shrink-0 flex-col items-center gap-1">
          <button type="button" aria-label={g.author.name} onClick={() => { haptic.selection(); open(i); }} className="rounded-full outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring active:scale-95">
            <Ring stories={g.stories}><Avatar name={g.author.name} id={g.author.id} src={g.author.photoUrl ?? undefined} className="size-full" /></Ring>
          </button>
          <span className={cn("w-full truncate text-center text-[11px]", g.seen ? "text-muted-foreground" : "font-medium text-foreground")}>{g.author.name.split(" ")[0]}</span>
        </div>
      ))}
      <StoryEditor open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
