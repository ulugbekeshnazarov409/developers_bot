"use client";
import { useState } from "react";
import { X } from "@/components/icons";
import { AppBar } from "@/components/app-bar";
import { UnderlineTabs } from "@/components/kit/tabs";
import { FeedPill } from "./feed-pill";
import { StoriesRow } from "@/components/stories/stories-row";
import { SuggestedFollows } from "@/components/growth/suggested-follows";
import { AppearanceTour } from "@/components/onboarding/appearance-tour";
import { ChipRow } from "@/components/kit/chip-row";
import { useT, type Key } from "@/i18n";
import type { FeedKey } from "@/lib/types";
import { PostList } from "./post-list";
import { RightRail } from "./right-rail";

/** Two primary feeds sit in the top tab bar; everything else is a one-tap filter chip underneath. */
const PRIMARY: { id: FeedKey; key: Key }[] = [{ id: "foryou", key: "feed.foryou" }, { id: "following", key: "feed.following" }];
const CHIPS: { id: FeedKey; key: Key }[] = [
  { id: "latest", key: "feed.latest" }, { id: "trending", key: "feed.trending" }, { id: "question", key: "feed.questions" },
  { id: "article", key: "feed.articles" }, { id: "discussion", key: "feed.discussions" },
];

export function HomeView() {
  const { t } = useT();
  const [feed, setFeed] = useState<FeedKey>("foryou");
  const [tag, setTag] = useState<string | null>(null);
  const isPrimary = PRIMARY.some((p) => p.id === feed);

  const chips = (
    <>
      <ChipRow toggle label={t("feed.filters")} className="pb-2.5 pt-[4.25rem] md:pt-2.5" items={CHIPS.map((c) => ({ id: c.id, label: t(c.key) }))} value={feed} onChange={(v) => setFeed((v || "foryou") as FeedKey)} />
        {tag && (
          <div className="hairline-b flex items-center gap-2 px-4 py-2">
            <span className="t-meta">{t("feed.tag")}</span>
            <button onClick={() => setTag(null)} className="inline-flex items-center gap-1 rounded-sm border border-border bg-secondary px-2 py-0.5 font-mono text-[length:calc(0.75rem*var(--fs-scale))] outline-none focus-visible:ring-2 focus-visible:ring-ring">#{tag}<X className="size-3" /></button>
          </div>
        )}
    </>
  );

  return (
    <div className="flex min-h-0 flex-1">
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Phones: stories sit above the floating feed pill. Desktop keeps the classic header + tabs. */}
        <StoriesRow className="shrink-0 pt-2 md:hidden" />
        <div className="hidden md:block">
          <AppBar title={t("nav.home")} />
          <StoriesRow className="border-b border-border py-3" />
          <UnderlineTabs fill layoutId="home-primary" items={PRIMARY.map((f) => ({ id: f.id, label: t(f.key) }))} value={isPrimary ? feed : ""} onChange={(v) => setFeed(v as FeedKey)} />
        </div>
        <div className="relative flex min-h-0 flex-1 flex-col">
        <div className="pointer-events-none absolute inset-x-0 top-2 z-30 flex items-center justify-center gap-3 px-3 md:hidden">
          <FeedPill label={t("nav.home")} items={PRIMARY.map((f) => ({ id: f.id, label: t(f.key) }))} value={isPrimary ? feed : ""} onChange={(v) => setFeed(v as FeedKey)} className="min-w-0 flex-1 max-w-80 [&>button]:flex-1 [&>button]:px-2" />
        </div>
        <div className="mx-auto flex min-h-0 w-full max-w-[var(--feed-w)] flex-1 flex-col">
          <PostList
            key={feed}
            feed={feed}
            filter={tag ? (p) => p.tags.includes(tag) : undefined}
            onTag={setTag}
            header={<>{chips}{feed === "foryou" && !tag && <SuggestedFollows />}</>}
            empty={feed === "following" ? t("feed.emptyFollowing") : t("feed.emptyFeed")}
          />
        </div>
        </div>
      </div>
      <AppearanceTour />
      <RightRail onTag={setTag} />
    </div>
  );
}
