"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Clock, Hash, Search, Users, X } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Cell, Section } from "@/components/kit/cell";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useChannelText, useT } from "@/i18n";
import { api } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import type { SearchResults } from "@/lib/types";
import { timeAgo } from "@/lib/time";
import { ChannelIcon } from "./channel-icon";
import { useCommunity } from "@/store/community-store";

const RECENT = "devbot-recent-search";
const readRecent = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT) ?? "[]"); } catch { return []; } };

/** Global search: debounced server query across posts, members and channels. */
export function SearchSheet({ open, onClose, onOpenPost, onPickChannel, onPickMember, onPickTag }: {
  open: boolean; onClose: () => void; onOpenPost: (id: string) => void; onPickChannel: (id: string) => void; onPickMember: (id: string) => void; onPickTag: (tag: string) => void;
}) {
  const { t } = useT();
  const chText = useChannelText();
  const [q, setQ] = useState("");
  const [data, setData] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>(readRecent);
  const seq = useRef(0);
  const posts = useCommunity((s) => s.posts);
  const trending = (() => { const c = new Map<string, number>(); posts.forEach((p) => p.tags.forEach((x) => c.set(x, (c.get(x) ?? 0) + 1))); return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([x]) => x); })();
  useBackButton(open ? onClose : null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const id = ++seq.current;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await api<SearchResults>(`/search?q=${encodeURIComponent(term)}`);
        if (id === seq.current) setData(r);
      } catch { /* keep previous results */ }
      finally { if (id === seq.current) setLoading(false); }
    }, 250);
    return () => clearTimeout(timer);
  }, [q]);

  const remember = () => {
    const term = q.trim();
    if (term.length < 2) return;
    const next = [term, ...recent.filter((x) => x !== term)].slice(0, 6);
    setRecent(next);
    try { localStorage.setItem(RECENT, JSON.stringify(next)); } catch { /* private mode */ }
  };
  const pick = (fn: () => void) => { remember(); haptic.selection(); onClose(); fn(); };
  const active = q.trim().length >= 2;
  const empty = active && data && !loading && !data.posts.length && !data.members.length && !data.channels.length;

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <div className="space-y-4 px-4 pb-4 pt-2">
          <DrawerTitle className="sr-only">{t("search.title")}</DrawerTitle>
          <label className="card-surface flex h-12 items-center gap-2.5 rounded-2xl px-3.5 text-muted-foreground">
            <Search className="size-[18px]" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search.ph")} className="h-full min-w-0 flex-1 bg-transparent text-[length:calc(1.0rem*var(--fs-scale))] text-foreground outline-none placeholder:text-muted-foreground" />
            {q && <button type="button" aria-label={t("search.clear")} onClick={() => setQ("")} className="grid size-5 place-items-center rounded-full bg-muted-foreground/30 text-background"><X className="size-3" /></button>}
          </label>

          {!active && (
            <div>
              {recent.length > 0 ? (
                <Section title={t("search.recent")}>
                  {recent.map((r) => <Cell key={r} icon={<Clock className="size-[18px]" />} title={r} onClick={() => setQ(r)} />)}
                </Section>
              ) : <p className="px-1 text-[length:calc(0.875rem*var(--fs-scale))] text-muted-foreground">{t("search.hint")}</p>}
              {trending.length > 0 && (
                <div className="mt-4">
                  <h3 className="px-1 pb-2 text-[length:calc(0.8125rem*var(--fs-scale))] font-medium uppercase tracking-wide text-muted-foreground">{t("ex.trendingTags")}</h3>
                  <div className="flex flex-wrap gap-2">
                    {trending.map((x) => <button key={x} onClick={() => pick(() => onPickTag(x))} className="rounded-full bg-primary/12 px-3 py-1.5 text-[length:calc(0.875rem*var(--fs-scale))] font-medium text-primary active:opacity-60">#{x}</button>)}
                  </div>
                </div>
              )}
            </div>
          )}

          {loading && !data && <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full rounded-2xl" />)}</div>}
          {empty && <p className="py-10 text-center text-[length:calc(0.9375rem*var(--fs-scale))] text-muted-foreground">{t("search.empty")}</p>}

          <AnimatePresence initial={false}>
            {active && data && (
              <motion.div key="res" initial={{ opacity: 0 }} animate={{ opacity: loading ? 0.6 : 1 }} className="space-y-4">
                {data.channels.length > 0 && (
                  <Section title={t("search.channels")}>
                    {data.channels.map((c) => <Cell key={c.id} icon={<ChannelIcon id={c.id} className="size-[18px]" />} title={chText.name(c.id, c.name)} subtitle={chText.desc(c.id, c.description)} onClick={() => pick(() => onPickChannel(c.id))} />)}
                  </Section>
                )}
                {data.members.length > 0 && (
                  <Section title={t("search.members")}>
                    {data.members.map((m) => (
                      <button key={m.id} onClick={() => pick(() => onPickMember(m.id))} className="flex w-full items-center gap-3 px-4 py-2.5 text-left active:bg-secondary">
                        <Avatar name={m.name} id={m.id} src={m.photoUrl ?? undefined} className="size-9" />
                        <span className="min-w-0 flex-1"><span className="block truncate text-[length:calc(0.96875rem*var(--fs-scale))]">{m.name}</span><span className="block truncate text-[length:calc(0.78125rem*var(--fs-scale))] text-muted-foreground">{m.role || "Developer"}{m.city ? ` · ${m.city}` : ""}</span></span>
                        <Users className="size-4 text-muted-foreground" />
                      </button>
                    ))}
                  </Section>
                )}
                {data.posts.length > 0 && (
                  <Section title={t("search.posts")}>
                    {data.posts.map((p) => <Cell key={p.id} icon={<Hash className="size-[18px]" />} title={p.title} subtitle={`${p.author.name} · ${timeAgo(p.createdAt)}`} onClick={() => pick(() => onOpenPost(p.id))} />)}
                  </Section>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
