"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { AlertCircle, ArrowUp, Check } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PullToRefresh } from "@/components/pull-to-refresh";
import { useDelayed } from "@/hooks/use-delayed";
import { useT } from "@/i18n";
import type { FeedKey, Post } from "@/lib/types";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { PostRow } from "./post-card";
import { useRouter } from "next/navigation";

const FEED_REFRESH_MS = 20_000;

/** Placeholder shaped like a PostRow: author line, title, two text lines, tag chips and the action bar. */
export function PostSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="post-row hairline-b space-y-3 px-4 py-4">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-1.5"><Skeleton className="h-3 w-28" /><Skeleton className="h-2.5 w-16" /></div>
            <Skeleton className="h-5 w-14 rounded-full" />
          </div>
          <Skeleton className="h-4 w-11/12" />
          <div className="space-y-1.5"><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-3/5" /></div>
          <div className="flex items-center gap-2 pt-1">
            <Skeleton className="h-5 w-12 rounded-md" /><Skeleton className="h-5 w-14 rounded-md" />
            <div className="ml-auto flex gap-3"><Skeleton className="h-4 w-9" /><Skeleton className="h-4 w-9" /><Skeleton className="size-4 rounded-full" /></div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Feed list bound to a server feed (cursor-paginated, pull-to-refresh, infinite scroll). */
export function PostList({ feed, filter, empty, onTag, className, header }: { feed: FeedKey | string; filter?: (p: Post) => boolean; empty: React.ReactNode; onTag?: (t: string) => void; className?: string; /** scrolls with the list */ header?: React.ReactNode }) {
  const { t } = useT();
  const router = useRouter();
  const state = useCommunity((s) => s.feeds[feed]);
  const posts = useCommunity((s) => s.posts);
  const { loadFeed, loadMoreFeed, refreshFeed, showFresh } = useCommunity.getState();
  const openPost = useUi((s) => s.openPost);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => { loadFeed(feed); }, [feed, loadFeed]);

  // Live feed: revalidate every 20 s while the tab is visible, and right away when it becomes visible/online again.
  const top = useRef<HTMLDivElement>(null);
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    const el = top.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setAtTop(e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const tick = () => { if (document.visibilityState === "visible" && navigator.onLine !== false) void refreshFeed(feed); };
    const id = setInterval(tick, FEED_REFRESH_MS);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); window.removeEventListener("online", tick); };
  }, [feed, refreshFeed]);
  const fresh = state?.fresh?.length ?? 0;
  useEffect(() => { if (fresh && atTop) showFresh(feed); }, [fresh, atTop, feed, showFresh]); // at the top: insert silently; scrolled down: offer the pill

  const list = useMemo(() => {
    const byId = new Map(posts.map((p) => [p.id, p]));
    const rows = (state?.ids ?? []).map((id) => byId.get(id)).filter((p): p is Post => !!p);
    return filter ? rows.filter(filter) : rows;
  }, [state?.ids, posts, filter]);

  const hasMore = !!state?.next;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) loadMoreFeed(feed); }, { rootMargin: "500px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, feed, loadMoreFeed, list.length]);

  const loading = !state || (state.status === "loading" && state.ids.length === 0);
  const showSkeleton = useDelayed(loading);

  return (
    <PullToRefresh onRefresh={() => loadFeed(feed, true)} className={className ?? "min-h-0 flex-1 overflow-y-auto overscroll-contain"}>
      <div ref={top} aria-hidden className="h-px" />
      {fresh > 0 && !atTop && (
        <div className="pointer-events-none sticky top-2 z-20 flex justify-center">
          <Button size="sm" className="pointer-events-auto gap-1.5 rounded-full shadow-lg" onClick={() => { showFresh(feed); top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>
            <ArrowUp className="size-3.5" />{fresh === 1 ? t("feed.newPostsOne") : t("feed.newPosts", { n: fresh })}
          </Button>
        </div>
      )}
      {header}
      {showSkeleton && <div className="feed-frame"><PostSkeleton /></div>}
      {state?.status === "error" && state.ids.length === 0 && (
        <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
          <AlertCircle className="size-8 text-subtle" /><p className="text-text-2">{t("err.load")}</p>
          <Button variant="outline" size="sm" onClick={() => loadFeed(feed, true)}>{t("err.retry")}</Button>
        </div>
      )}
      <motion.div initial={false} className={list.length ? "feed-frame" : undefined}>
        {list.map((p) => <div key={p.id} className="cv-auto"><PostRow post={p} onOpen={openPost} onTag={onTag} onAuthor={(id) => router.push(`/developers/${id}`)} /></div>)}
      </motion.div>
      <div ref={sentinel} className="py-6 text-center">
        {state?.loadingMore ? <PostSkeleton rows={1} /> : !hasMore && list.length > 0 ? <span className="t-meta inline-flex items-center gap-1"><Check className="size-3.5" /> {t("feed.end")}</span> : null}
      </div>
      {!loading && state?.status !== "error" && state && list.length === 0 && <div className="px-6 py-16 text-center text-[length:calc(0.875rem*var(--fs-scale))] text-text-2">{empty}</div>}
    </PullToRefresh>
  );
}
