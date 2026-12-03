"use client";
import { useEffect, useState } from "react";
import { Play, StarFill } from "@/components/icons";
import { useT } from "@/i18n";
import { api } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import type { Story, StoryGroup } from "@/lib/types";
import { useStories } from "@/store/story-store";
import { primeStoryVideo } from "./story-video";

/** Short date label under a highlight bubble ("12 Nov"). */
const day = (ms: number, lang: string) => new Date(ms).toLocaleDateString(lang === "uz" ? "uz-Latn" : lang, { day: "numeric", month: "short" });

/**
 * Stories the member pinned to their profile. Each bubble opens the whole set in the story viewer, starting there.
 * Hidden when there are none (owners pin from the ⋯ menu of their own story).
 */
export function HighlightsRow({ author, isMe }: { author: StoryGroup["author"]; isMe: boolean }) {
  const { t, lang } = useT();
  const rev = useStories((s) => s.highlightsRev);
  const play = useStories((s) => s.play);
  const [items, setItems] = useState<Story[] | null>(null);

  useEffect(() => {
    let live = true;
    api<{ stories: Story[] }>(`/members/${isMe ? "me" : author.id}/highlights`).then((r) => live && setItems(r.stories)).catch(() => live && setItems([]));
    return () => { live = false; };
  }, [author.id, isMe, rev]);

  if (!items?.length) return null;
  const open = (i: number) => {
    haptic.selection(); primeStoryVideo();
    play({ author, mine: isMe, seen: true, stories: items }, i);
  };

  return (
    <section className="pt-4" aria-label={t("storyh.title")}>
      <h3 className="t-overline flex items-center gap-1.5 px-4 pb-2"><StarFill className="size-3 text-amber-500" />{t("storyh.title")}</h3>
      <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-1" role="list">
        {items.map((s, i) => (
          <div key={s.id} role="listitem" className="flex w-[4.25rem] shrink-0 flex-col items-center gap-1">
            <button type="button" onClick={() => open(i)} aria-label={s.caption || t("storyh.title")}
              className="relative size-[4.25rem] overflow-hidden rounded-full p-[3px] outline-none ring-2 ring-border transition-transform focus-visible:ring-ring active:scale-95">
              <span className="relative block size-full overflow-hidden rounded-full bg-[var(--fill)]">
                {s.media.kind === "photo"
                  // eslint-disable-next-line @next/next/no-img-element -- media proxy URL, tiny thumbnail
                  ? <img src={s.media.url} alt="" loading="lazy" className="size-full object-cover" draggable={false} />
                  : <><video src={`${s.media.url}#t=0.1`} muted playsInline preload="metadata" className="size-full object-cover" aria-hidden /><Play className="absolute inset-0 m-auto size-4 fill-white text-white drop-shadow" /></>}
              </span>
            </button>
            <span className="w-full truncate text-center text-[11px] text-muted-foreground">{s.caption || day(s.createdAt, lang)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
