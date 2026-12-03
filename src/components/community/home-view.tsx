"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Search, X } from "@/components/icons";
import { AppBar } from "@/components/app-bar";
import { UnderlineTabs } from "@/components/kit/tabs";
import { FeedPill } from "./feed-pill";
import { useT, type Key } from "@/i18n";
import { haptic } from "@/lib/haptics";
import type { FeedKey } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useUi } from "@/store/ui-store";
import { PostList } from "./post-list";
import { RightRail } from "./right-rail";

const SearchSheet = dynamic(() => import("./search-sheet").then((m) => m.SearchSheet), { ssr: false });

/** Two primary feeds sit in the top tab bar; everything else is a one-tap filter chip underneath. */
const PRIMARY: { id: FeedKey; key: Key }[] = [{ id: "foryou", key: "feed.foryou" }, { id: "following", key: "feed.following" }];
const CHIPS: { id: FeedKey; key: Key }[] = [
  { id: "latest", key: "feed.latest" }, { id: "trending", key: "feed.trending" }, { id: "question", key: "feed.questions" },
  { id: "article", key: "feed.articles" }, { id: "discussion", key: "feed.discussions" },
];

export function HomeView() {
  const { t } = useT();
  const router = useRouter();
  const openPost = useUi((s) => s.openPost);
  const [feed, setFeed] = useState<FeedKey>("foryou");
  const [tag, setTag] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const isPrimary = PRIMARY.some((p) => p.id === feed);

  const chips = (
    <>
        <div role="group" aria-label={t("feed.filters")} className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-2.5 pt-16 md:pt-2.5">
          {CHIPS.map((c) => {
            const on = feed === c.id;
            return (
              <button
                key={c.id} type="button" aria-pressed={on}
                onClick={() => { haptic.selection(); setFeed(on ? "foryou" : c.id); }}
                className={cn("h-8 shrink-0 rounded-full border px-3.5 text-[length:calc(0.8125rem*var(--fs-scale))] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  on ? "border-transparent bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground active:bg-muted")}
              >
                {t(c.key)}
              </button>
            );
          })}
        </div>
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
        {/* Desktop keeps the classic header + tabs; phones get the floating Telegram-style pill below. */}
        <div className="hidden md:block">
          <AppBar title={t("nav.home")} />
          <UnderlineTabs fill layoutId="home-primary" items={PRIMARY.map((f) => ({ id: f.id, label: t(f.key) }))} value={isPrimary ? feed : ""} onChange={(v) => setFeed(v as FeedKey)} />
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-2 z-30 flex items-center justify-center gap-3 px-3 md:hidden">
          <FeedPill label={t("nav.home")} items={PRIMARY.map((f) => ({ id: f.id, label: t(f.key) }))} value={isPrimary ? feed : ""} onChange={(v) => setFeed(v as FeedKey)} className="min-w-0 flex-1 max-w-72 [&>button]:flex-1 [&>button]:px-2" />
          <button type="button" aria-label={t("common.search")} onClick={() => { haptic.selection(); setSearchOpen(true); }}
            className="pointer-events-auto grid size-11 shrink-0 place-items-center rounded-full border border-border bg-card text-foreground shadow-lg shadow-black/10 outline-none active:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><Search className="size-[18px]" /></button>
        </div>
        <div className="mx-auto flex min-h-0 w-full max-w-[var(--feed-w)] flex-1 flex-col">
          <PostList
            key={feed}
            feed={feed}
            filter={tag ? (p) => p.tags.includes(tag) : undefined}
            onTag={setTag}
            header={chips}
            empty={feed === "following" ? t("feed.emptyFollowing") : t("feed.emptyFeed")}
          />
        </div>
      </div>
      <RightRail onTag={setTag} />
      <SearchSheet
        open={searchOpen} onClose={() => setSearchOpen(false)} onOpenPost={openPost}
        onPickChannel={(id) => router.push(`/channels?open=${id}`)} onPickMember={(id) => router.push(`/developers/${id}`)} onPickTag={setTag}
      />
    </div>
  );
}
