"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Search, X } from "@/components/icons";
import { AppBar, BarButton } from "@/components/app-bar";
import { UnderlineTabs } from "@/components/kit/tabs";
import { useT, type Key } from "@/i18n";
import type { FeedKey } from "@/lib/types";
import { useUi } from "@/store/ui-store";
import { PostList } from "./post-list";
import { RightRail } from "./right-rail";
import { HomeOverview } from "./home-overview";

const SearchSheet = dynamic(() => import("./search-sheet").then((m) => m.SearchSheet), { ssr: false });

const FILTERS: { id: FeedKey; key: Key }[] = [
  { id: "foryou", key: "feed.foryou" }, { id: "following", key: "feed.following" }, { id: "latest", key: "feed.latest" },
  { id: "trending", key: "feed.trending" }, { id: "question", key: "feed.questions" }, { id: "article", key: "feed.articles" }, { id: "discussion", key: "feed.discussions" },
];

export function HomeView() {
  const { t } = useT();
  const router = useRouter();
  const openPost = useUi((s) => s.openPost);
  const [feed, setFeed] = useState<FeedKey>("foryou");
  const [tag, setTag] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <AppBar title={t("nav.home")} actions={<BarButton className="md:hidden" label={t("common.search")} onClick={() => setSearchOpen(true)}><Search className="size-[18px]" /></BarButton>} />
        <UnderlineTabs layoutId="home-filters" items={FILTERS.map((f) => ({ id: f.id, label: t(f.key) }))} value={feed} onChange={(v) => setFeed(v as FeedKey)} />
        {tag && (
          <div className="hairline-b flex items-center gap-2 px-4 py-2">
            <span className="t-meta">{t("feed.tag")}</span>
            <button onClick={() => setTag(null)} className="inline-flex items-center gap-1 rounded-sm border border-border bg-secondary px-2 py-0.5 font-mono text-[length:calc(0.75rem*var(--fs-scale))]">#{tag}<X className="size-3" /></button>
          </div>
        )}
        <div className="mx-auto flex min-h-0 w-full max-w-[var(--feed-w)] flex-1 flex-col">
          <PostList
            key={feed}
            feed={feed}
            filter={tag ? (p) => p.tags.includes(tag) : undefined}
            onTag={setTag}
            header={feed === "foryou" && !tag ? <HomeOverview onTag={setTag} /> : undefined}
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
