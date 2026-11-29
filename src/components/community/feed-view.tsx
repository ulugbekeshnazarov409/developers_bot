"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { Bell, Check, LayoutGrid, List, ListFilter, Search, X } from "lucide-react";
import { AppBar, BarButton } from "@/components/app-bar";
import { Chip } from "@/components/onboarding/choice";
import { PullToRefresh } from "@/components/pull-to-refresh";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu } from "@/components/ui/menu";
import { useChannelText, useT } from "@/i18n";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { PostCard, PostTile } from "./post-card";

const NotificationsSheet = dynamic(() => import("./notifications-sheet").then((m) => m.NotificationsSheet), { ssr: false });
const SearchSheet = dynamic(() => import("./search-sheet").then((m) => m.SearchSheet), { ssr: false });

export function FeedView() {
  const { t } = useT();
  const chText = useChannelText();
  const router = useRouter();
  const posts = useCommunity((s) => s.posts);
  const channels = useCommunity((s) => s.channels);
  const load = useCommunity((s) => s.load);
  const loadMore = useCommunity((s) => s.loadMore);
  const hasMore = useCommunity((s) => !!s.nextCursor);
  const loadingMore = useCommunity((s) => s.loadingMore);
  const unread = useCommunity((s) => s.unread);
  const openPost = useUi((s) => s.openPost);

  const [channel, setChannel] = useState(useSearchParams().get("channel") ?? "all");
  const [tag, setTag] = useState<string | null>(null);
  const [sort, setSort] = useState<"new" | "top">("new");
  const [view, setView] = useState<"list" | "grid">("list");
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);

  const list = useMemo(() => {
    const score = (p: (typeof posts)[number]) => p.likes * 3 + p.commentCount * 2;
    return posts
      .filter((p) => (channel === "all" || p.channelId === channel) && (!tag || p.tags.includes(tag)))
      .sort((a, b) => (sort === "top" ? score(b) - score(a) || b.createdAt - a.createdAt : b.createdAt - a.createdAt));
  }, [posts, channel, tag, sort]);

  // Joined channels first, so the chip row starts with what the user cares about.
  const chips = useMemo(() => [...channels].sort((a, b) => Number(b.joined) - Number(a.joined)), [channels]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) loadMore(); }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loadMore, list.length]);

  // Warm up code-split chunks while idle so the first tap feels instant.
  useEffect(() => {
    const warm = () => { import("./post-sheet"); import("./composer-sheet"); import("@/components/editor/rich-editor"); };
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(warm); else setTimeout(warm, 1500);
  }, []);

  const onTag = useCallback((x: string) => setTag(x), []);

  return (
    <>
      <AppBar
        title={
          <span className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-primary to-fuchsia-500 text-[15px] font-bold text-primary-foreground">#</span>
            {t("feed.title")}
          </span>
        }
        actions={
          <>
            <BarButton label={t("search.title")} onClick={() => setSearchOpen(true)}><Search className="size-5" /></BarButton>
            <BarButton label={t("notif.title")} onClick={() => setNotifOpen(true)}>
              <Bell className="size-5" />
              <AnimatePresence>
                {unread > 0 && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 600, damping: 16 }} className="absolute right-0 top-0 grid min-w-[16px] place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-4 text-white ring-2 ring-background">
                    {unread > 9 ? "9+" : unread}
                  </motion.span>
                )}
              </AnimatePresence>
            </BarButton>
            <DropdownMenu
              trigger={<button type="button" aria-label={t("feed.options")} className="relative grid size-9 place-items-center rounded-full outline-none active:bg-secondary"><ListFilter className="size-5" /></button>}
              items={[
                { type: "label", label: t("sort.new") + " / " + t("sort.top") },
                { label: t("sort.new"), checked: sort === "new", onSelect: () => setSort("new") },
                { label: t("sort.top"), checked: sort === "top", onSelect: () => setSort("top") },
                { type: "separator" },
                { label: t("view.list"), icon: <List className="size-4" />, checked: view === "list", onSelect: () => setView("list") },
                { label: t("view.grid"), icon: <LayoutGrid className="size-4" />, checked: view === "grid", onSelect: () => setView("grid") },
              ]}
            />
          </>
        }
      />

      <div className="flex shrink-0 items-center gap-2 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
        {tag && (
          <motion.button initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} onClick={() => setTag(null)} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-primary px-3 text-[13.5px] font-semibold text-primary-foreground">
            #{tag} <X className="size-3.5" />
          </motion.button>
        )}
        <Chip compact label={t("feed.all")} selected={channel === "all"} onClick={() => setChannel("all")} />
        {chips.map((c) => <Chip compact key={c.id} label={chText.name(c.id, c.name)} selected={channel === c.id} onClick={() => setChannel(c.id)} />)}
      </div>

      <PullToRefresh onRefresh={load} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
        <LayoutGroup>
          <AnimatePresence mode="wait" initial={false}>
            {view === "list" ? (
              <motion.div key="list" className="space-y-2.5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AnimatePresence mode="popLayout" initial={false}>
                  {list.map((p, i) => (
                    <motion.div key={p.id} layout className="cv-auto" initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ type: "spring", stiffness: 380, damping: 32, delay: Math.min(i, 5) * 0.04 }}>
                      <PostCard post={p} onOpen={openPost} onTag={onTag} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            ) : (
              <motion.div key="grid" className="columns-2 gap-2.5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {list.map((p, i) => (
                  <motion.div key={p.id} initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 30, delay: Math.min(i, 8) * 0.035 }}>
                    <PostTile post={p} onOpen={openPost} />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </LayoutGroup>
        <div ref={sentinel} className="py-4 text-center text-[13px] text-muted-foreground">
          {loadingMore ? <Skeleton className="mx-auto h-32 w-full rounded-2xl" /> : !hasMore && list.length > 0 ? <span className="flex items-center justify-center gap-1"><Check className="size-3.5" /> {t("feed.end")}</span> : null}
        </div>
        {list.length === 0 && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-16 text-center text-[15px] text-muted-foreground">{t("feed.empty")}</motion.p>}
      </PullToRefresh>

      <NotificationsSheet open={notifOpen} onClose={() => setNotifOpen(false)} onOpenPost={openPost} />
      <SearchSheet
        open={searchOpen} onClose={() => setSearchOpen(false)} onOpenPost={openPost}
        onPickChannel={(id) => { setChannel(id); setTag(null); }} onPickMember={(name) => router.push(`/members?q=${encodeURIComponent(name)}`)}
        onPickTag={(x) => { setTag(x); setChannel("all"); }}
      />
    </>
  );
}
