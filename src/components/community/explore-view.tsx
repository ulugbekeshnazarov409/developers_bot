"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "@/components/icons";
import { AppBar } from "@/components/app-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { UnderlineTabs } from "@/components/kit/tabs";
import { useT } from "@/i18n";
import { api } from "@/lib/api";
import type { SearchResults } from "@/lib/types";
import { useCommunity } from "@/store/community-store";
import { ChannelRow } from "./channels-view";
import { DeveloperRow } from "./developer-row";
import { PostList } from "./post-list";
import { PostRow } from "./post-card";
import { useUi } from "@/store/ui-store";

type Tab = "discussions" | "developers" | "channels" | "tags";

/** Discovery: trending topics, contributors, channels and discussions; server-backed search across all of them. */
export function ExploreView() {
  const { t } = useT();
  const explore = useCommunity((s) => s.explore);
  const channels = useCommunity((s) => s.channels);
  const openPost = useUi((s) => s.openPost);
  const [tab, setTab] = useState<Tab>("discussions");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [res, setRes] = useState<SearchResults | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => { useCommunity.getState().loadExplore(); }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { const id = setTimeout(() => setRes(null), 0); return () => clearTimeout(id); }
    let live = true;
    const id = setTimeout(async () => {
      setSearching(true);
      try { const r = await api<SearchResults>(`/search?q=${encodeURIComponent(term)}`); if (live) setRes(r); } catch { /* keep previous */ }
      finally { if (live) setSearching(false); }
    }, 250);
    return () => { live = false; clearTimeout(id); };
  }, [q]);

  const active = q.trim().length >= 2;
  const counts = useMemo(() => ({ discussions: res?.posts.length, developers: res?.members.length, channels: res?.channels.length }), [res]);
  const none = (n?: number) => active && res && !searching && n === 0;

  return (
    <>
      <AppBar title={t("ex.title")} />
      <div className="hairline-b px-4 py-2.5">
        <label className="flex h-9 items-center gap-2 rounded-md border border-border bg-surface px-2.5 text-subtle focus-within:border-foreground/50">
          <Search className="size-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ex.search")} aria-label={t("ex.search")} className="h-full min-w-0 flex-1 bg-transparent text-[length:calc(0.875rem*var(--fs-scale))] text-foreground outline-none placeholder:text-subtle" />
          {q && <button aria-label={t("search.clear")} onClick={() => setQ("")} className="text-subtle hover:text-foreground"><X className="size-4" /></button>}
        </label>
      </div>
      <UnderlineTabs layoutId="explore-tabs" value={tab} onChange={(v) => setTab(v as Tab)} items={[
        { id: "discussions", label: t("ex.tab.discussions"), count: counts.discussions }, { id: "developers", label: t("ex.tab.developers"), count: counts.developers },
        { id: "channels", label: t("ex.tab.channels"), count: counts.channels }, { id: "tags", label: t("ex.tab.tags") },
      ]} />

      <div className="mx-auto flex min-h-0 w-full max-w-[var(--feed-w)] flex-1 flex-col">
        {tab === "discussions" && (active
          ? <div className="flex-1 overflow-y-auto">{searching && !res && <Skeleton className="m-4 h-24" />}{res?.posts.map((p) => <PostRow key={p.id} post={p} onOpen={openPost} />)}{none(res?.posts.length) && <p className="px-6 py-14 text-center text-text-2">{t("ex.noResults")}</p>}</div>
          : <>
              {tag && <div className="hairline-b flex items-center gap-2 px-4 py-2"><button onClick={() => setTag(null)} className="inline-flex items-center gap-1 rounded-sm border border-border bg-secondary px-2 py-0.5 font-mono text-[length:calc(0.75rem*var(--fs-scale))]">#{tag}<X className="size-3" /></button></div>}
              <PostList feed="trending" filter={tag ? (p) => p.tags.includes(tag) : undefined} onTag={setTag} empty={t("feed.emptyFeed")} />
            </>)}

        {tab === "developers" && (
          <div className="min-h-0 flex-1 overflow-y-auto">
            {active ? <>{res?.members.map((m) => <DeveloperRow key={m.id} m={m} />)}{none(res?.members.length) && <p className="px-6 py-14 text-center text-text-2">{t("ex.noResults")}</p>}</>
              : <>
                  {explore && explore.contributors.length > 0 && <><h2 className="t-overline px-4 pb-1 pt-4">{t("ex.contributors")}</h2>{explore.contributors.map((m) => <DeveloperRow key={m.id} m={m} />)}</>}
                  {explore && explore.active.length > 0 && <><h2 className="t-overline px-4 pb-1 pt-5">{t("ex.active")}</h2>{explore.active.map((m) => <DeveloperRow key={`a-${m.id}`} m={m} />)}</>}
                  {!explore && <Skeleton className="m-4 h-40" />}
                </>}
          </div>
        )}

        {tab === "channels" && (
          <div className="min-h-0 flex-1 overflow-y-auto">
            {(active ? res?.channels ?? [] : channels).map((c) => <ChannelRow key={c.id} c={c} />)}
            {none(res?.channels.length) && <p className="px-6 py-14 text-center text-text-2">{t("ex.noResults")}</p>}
          </div>
        )}

        {tab === "tags" && (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <h2 className="t-overline px-4 pb-1 pt-4">{t("ex.trendingTags")}</h2>
            {!explore && <Skeleton className="m-4 h-40" />}
            {explore?.tags.map((x, i) => (
              <button key={x.tag} onClick={() => { setTag(x.tag); setTab("discussions"); setQ(""); }} className="hairline-b flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-secondary/50">
                <span className="w-5 text-right font-mono text-[length:calc(0.75rem*var(--fs-scale))] text-subtle">{i + 1}</span>
                <span className="flex-1 font-mono">#{x.tag}</span>
                <span className="t-meta">{t("ex.tagCount", { n: x.count })}</span>
              </button>
            ))}
            {explore && explore.tags.length === 0 && <p className="px-6 py-14 text-center text-text-2">{t("ex.noResults")}</p>}
            <Link href="/channels" className="sr-only">{t("nav.channels")}</Link>
          </div>
        )}
      </div>
    </>
  );
}
