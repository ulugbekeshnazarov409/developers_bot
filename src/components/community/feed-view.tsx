"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, AnimatePresence as AP, LayoutGroup, motion } from "motion/react";
import { Bell, LayoutGrid, List, Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TabsBar } from "@/components/ui/tabs";
import { Chip } from "@/components/onboarding/choice";
import { PullToRefresh } from "@/components/pull-to-refresh";
import { useT, type Key } from "@/i18n";
import { getTg } from "@/lib/telegram";
import { useRouter } from "next/navigation";
import { useCommunity } from "@/store/community-store";
import { PageHeader } from "./page-header";
import { PostCard, PostTile } from "./post-card";
import { Skeleton } from "@/components/ui/skeleton";

// Heavy, interaction-only UI is code-split (editor, markdown renderer, sheets).
const PostSheet = dynamic(() => import("./post-sheet").then((m) => m.PostSheet), { ssr: false });
const ComposerSheet = dynamic(() => import("./composer-sheet").then((m) => m.ComposerSheet), { ssr: false });
const NotificationsSheet = dynamic(() => import("./notifications-sheet").then((m) => m.NotificationsSheet), { ssr: false });
const SearchSheet = dynamic(() => import("./search-sheet").then((m) => m.SearchSheet), { ssr: false });

export function FeedView() {
  const { t } = useT();
  const posts = useCommunity((s) => s.posts);
  const channels = useCommunity((s) => s.channels);
  const load = useCommunity((s) => s.load);
  const loadMore = useCommunity((s) => s.loadMore);
  const hasMore = useCommunity((s) => !!s.nextCursor);
  const loadingMore = useCommunity((s) => s.loadingMore);
  const unread = useCommunity((s) => s.unread);
  const router = useRouter();
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const [channel, setChannel] = useState("all");
  const [tag, setTag] = useState<string | null>(null);
  const [sort, setSort] = useState<"new" | "top">("new");
  const [q, setQ] = useState("");
  const [view, setView] = useState<"list" | "grid">("list");
  const [composer, setComposer] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  // Deep link: t.me/<bot>?startapp=post_<id>
  const [openId, setOpenId] = useState<string | null>(() => {
    const sp = getTg()?.initDataUnsafe.start_param;
    return sp?.startsWith("post_") ? sp.slice(5) : null;
  });

  const trending = useMemo(() => {
    const count = new Map<string, number>();
    posts.forEach((p) => p.tags.forEach((x) => count.set(x, (count.get(x) ?? 0) + 1)));
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([x]) => x);
  }, [posts]);

  const closePost = useCallback(() => setOpenId(null), []);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return posts
      .filter((p) => (channel === "all" || p.channelId === channel) && (!tag || p.tags.includes(tag)) &&
        (!needle || p.title.toLowerCase().includes(needle) || p.body.toLowerCase().includes(needle)))
      .sort((a, b) => (sort === "top" ? b.likes * 3 + b.commentCount * 2 - (a.likes * 3 + a.commentCount * 2) || b.createdAt - a.createdAt : b.createdAt - a.createdAt));
  }, [posts, channel, tag, q, sort]);

  // Infinite scroll: load the next page when the sentinel nears the viewport.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) loadMore(); }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loadMore, list.length]);

  // Warm up the code-split chunks while the browser is idle so the first tap feels instant.
  useEffect(() => {
    const warm = () => { import("./post-sheet"); import("./composer-sheet"); import("@/components/editor/rich-editor"); };
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(warm); else setTimeout(warm, 1500);
  }, []);

  const chanName = (id: string, fallback: string) => { const k = `chan.${id}.n` as Key; const v = t(k); return v === k ? fallback : v; };

  return (
    <>
      <PageHeader
        title={t("feed.title")} subtitle={t("feed.sub")}
        action={
          <div className="flex gap-2">
            <Button variant="secondary" size="icon" aria-label={t("search.title")} onClick={() => setSearchOpen(true)}><Search className="size-[18px]" /></Button>
            <Button variant="secondary" size="icon" aria-label={t("notif.title")} onClick={() => setNotifOpen(true)} className="relative">
              <Bell className="size-[18px]" />
              <AP>{unread > 0 && (
                <motion.span key="b" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 600, damping: 16 }} className="absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-bold leading-[18px] text-white ring-2 ring-background">{unread > 9 ? "9+" : unread}</motion.span>
              )}</AP>
            </Button>
          </div>
        }
      />

      <div className="shrink-0 space-y-3 px-4 pb-3">
        <label className="flex h-10 items-center gap-2 rounded-xl bg-card px-3 text-muted-foreground">
          <Search className="size-[17px]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("feed.search")} className="h-full flex-1 bg-transparent text-[16px] text-foreground outline-none placeholder:text-muted-foreground" />
          <AnimatePresence>
            {q && (
              <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} type="button" aria-label="Clear" onClick={() => setQ("")} className="grid size-5 place-items-center rounded-full bg-muted-foreground/30 text-background"><X className="size-3" /></motion.button>
            )}
          </AnimatePresence>
        </label>
        <div className="flex items-center gap-2">
          <TabsBar className="flex-1" layoutId="sort-pill" items={[{ id: "new", label: t("sort.new") }, { id: "top", label: t("sort.top") }]} value={sort} onChange={(v) => setSort(v as "new" | "top")} />
          <TabsBar className="w-[88px]" layoutId="view-pill" items={[{ id: "list", label: <List className="size-[18px]" />, aria: t("view.list") }, { id: "grid", label: <LayoutGrid className="size-[18px]" />, aria: t("view.grid") }]} value={view} onChange={(v) => setView(v as "list" | "grid")} />
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          <Chip label={t("feed.all")} selected={channel === "all"} onClick={() => setChannel("all")} />
          {channels.map((c) => <Chip key={c.id} label={chanName(c.id, c.name)} selected={channel === c.id} onClick={() => setChannel(c.id)} />)}
        </div>
        {trending.length > 0 && (
          <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
            <span className="shrink-0 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">{t("feed.trending")}</span>
            {trending.map((x) => (
              <motion.button key={x} whileTap={{ scale: 0.92 }} onClick={() => setTag(tag === x ? null : x)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[13px] font-medium transition-colors ${tag === x ? "bg-primary text-primary-foreground" : "bg-primary/12 text-primary"}`}>
                #{x}
              </motion.button>
            ))}
          </div>
        )}
      </div>

      <PullToRefresh onRefresh={load} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-24">
        <div ref={scroller}>
          <LayoutGroup>
            <AnimatePresence mode="wait" initial={false}>
              {view === "list" ? (
                <motion.div key="list" className="space-y-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <AnimatePresence mode="popLayout" initial={false}>
                    {list.map((p, i) => (
                      <motion.div key={p.id} layout className="cv-auto" initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ type: "spring", stiffness: 380, damping: 32, delay: Math.min(i, 5) * 0.04 }}>
                        <PostCard post={p} onOpen={setOpenId} onTag={setTag} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </motion.div>
              ) : (
                <motion.div key="grid" className="columns-2 gap-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {list.map((p, i) => (
                    <motion.div key={p.id} initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 30, delay: Math.min(i, 8) * 0.035 }}>
                      <PostTile post={p} onOpen={setOpenId} />
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </LayoutGroup>
          <div ref={sentinel} className="py-4 text-center text-[13px] text-muted-foreground">
            {loadingMore ? <Skeleton className="mx-auto h-36 w-full rounded-2xl" /> : !hasMore && list.length > 0 ? t("feed.end") : null}
          </div>
          {list.length === 0 && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-16 text-center text-[15px] text-muted-foreground">{t("feed.empty")}</motion.p>}
        </div>
      </PullToRefresh>

      <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 380, damping: 20, delay: 0.3 }} className="absolute bottom-[calc(5.75rem+var(--tg-safe-bottom,0px))] right-4 z-10">
        <Button size="icon-lg" aria-label={t("feed.new")} onClick={() => setComposer(true)} className="size-14 shadow-xl shadow-primary/40">
          <Plus className="size-6" />
        </Button>
      </motion.div>

      <PostSheet postId={openId} onClose={closePost} />
      <NotificationsSheet open={notifOpen} onClose={() => setNotifOpen(false)} onOpenPost={setOpenId} />
      <SearchSheet
        open={searchOpen} onClose={() => setSearchOpen(false)} onOpenPost={setOpenId}
        onPickChannel={(id) => { setChannel(id); setTag(null); }} onPickMember={(name) => router.push(`/members?q=${encodeURIComponent(name)}`)}
      />
      <ComposerSheet open={composer} onClose={() => setComposer(false)} onCreated={setOpenId} />
    </>
  );
}
