"use client";
import { Reveal } from "@/components/motion/reveal";
import { EmptyState } from "@/components/kit/empty-state";
import { FLOAT_SURFACE } from "@/components/kit/floating";
import { cn } from "@/lib/utils";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { AlertCircle, ArrowUp, Check, MessagesSquare } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PullToRefresh } from "@/components/pull-to-refresh";
import { useDelayed } from "@/hooks/use-delayed";
import { useT } from "@/i18n";
import type { FeedKey, Post } from "@/lib/types";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { PostRow } from "./post-card";
import { useRouter } from "next/navigation";

const FEED_REFRESH_MS = 45_000; // fallback cadence; /api/live pings on new posts

/** Placeholder shaped like a PostRow: author line, title, two text lines, tag chips and the action bar. */
export function PostSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-3 py-1.5">
          <Card className="gap-3 rounded-2xl py-4 shadow-sm">
            <div className="flex items-center gap-3 px-4">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-1.5"><Skeleton className="h-3.5 w-32" /><Skeleton className="h-2.5 w-20" /></div>
              <Skeleton className="h-5 w-16 rounded-pill" />
            </div>
            <div className="space-y-2 px-4">
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-4/5" />
            </div>
            <div className="mx-4 flex items-center justify-between border-t border-border pt-3"><Skeleton className="h-6 w-12 rounded-pill" /><Skeleton className="h-6 w-12 rounded-pill" /><Skeleton className="h-6 w-8 rounded-pill" /><Skeleton className="h-6 w-8 rounded-pill" /></div>
          </Card>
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
  // realtime ping from /api/live → revalidate right away instead of waiting for the next tick
  const ping = useCommunity((s) => s.feedPing);
  useEffect(() => { if (ping) void refreshFeed(feed); }, [ping, feed, refreshFeed]);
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
          <Button variant="outline" className={cn("pointer-events-auto h-11 gap-2 rounded-pill px-5 text-[length:calc(1rem*var(--fs-scale))] font-semibold tracking-[-0.01em] text-primary hover:bg-card hover:text-primary active:scale-[0.97] dark:bg-card dark:hover:bg-card", FLOAT_SURFACE)} onClick={() => { showFresh(feed); top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>
            <ArrowUp className="size-5 stroke-[2.5]" />{fresh === 1 ? t("feed.newPostsOne") : t("feed.newPosts", { n: fresh })}
          </Button>
        </div>
      )}
      {header}
      {!atTop && fresh === 0 && (
        <div className="pointer-events-none sticky top-2 z-20 flex justify-center">
          <Button size="icon" variant="outline" aria-label={t("feed.top")} className={cn("pointer-events-auto size-11 rounded-full text-primary hover:bg-card hover:text-primary active:scale-95 dark:bg-card dark:hover:bg-card", FLOAT_SURFACE)} onClick={() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
            <ArrowUp className="size-5 stroke-[2.5]" />
          </Button>
        </div>
      )}
      {showSkeleton && <PostSkeleton />}
      {state?.status === "error" && state.ids.length === 0 && (
        <EmptyState icon={<AlertCircle />} title={t("err.load")} action={<Button variant="outline" size="sm" onClick={() => loadFeed(feed, true)}>{t("err.retry")}</Button>} />
      )}
      <motion.div initial={false} className={list.length ? "pb-24 md:pb-2" : undefined}>
        {list.map((p, i) => <Reveal key={p.id} index={i % 20} className="cv-auto"><PostRow post={p} onOpen={openPost} onTag={onTag} onAuthor={(id) => router.push(`/developers/${id}`)} /></Reveal>)}
      </motion.div>
      <div ref={sentinel} className="py-6 text-center">
        {state?.loadingMore ? <PostSkeleton rows={1} /> : !hasMore && list.length > 0 ? <span className="t-meta inline-flex items-center gap-1"><Check className="size-3.5" /> {t("feed.end")}</span> : null}
      </div>
      {!loading && state?.status !== "error" && state && list.length === 0 && <EmptyState icon={<MessagesSquare />} description={empty} />}
    </PullToRefresh>
  );
}
