"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Check, UserPlus, X } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";
import { api } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import type { Member } from "@/lib/types";
import { useCommunity } from "@/store/community-store";

type Item = { member: Member; shared: string[] };
const KEY = "devbot-suggest-dismissed";
/** Shown until you follow this many people (or dismiss it). */
const ENOUGH = 5;

const dismissedAt = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };

/**
 * "Who to follow" carousel at the top of Home for members with a thin network — the cold-start fix
 * that makes the Following feed worth opening. Dismissal is remembered for two weeks.
 */
export function SuggestedFollows() {
  const { t } = useT();
  const router = useRouter();
  const me = useCommunity((s) => s.me);
  const [items, setItems] = useState<Item[] | null>(null);
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if (!me) return;
    let live = true;
    void (async () => {
      if (Date.now() - dismissedAt() < 14 * 86400_000) return;
      const mine = await api<Member>("/members/" + me.id).catch(() => null);
      if (!live || (mine && mine.followingCount >= ENOUGH)) return;
      const r = await api<{ items: Item[] }>("/members/suggested").catch(() => null);
      if (live && r?.items.length) { setItems(r.items); setHidden(false); }
    })();
    return () => { live = false; };
  }, [me]);

  const toggle = (id: string) => {
    const on = !followed.has(id);
    haptic.selection();
    setFollowed((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });
    api(`/members/${id}/follow`, { method: on ? "PUT" : "DELETE" }).catch(() => setFollowed((s) => { const n = new Set(s); if (on) n.delete(id); else n.add(id); return n; }));
    useCommunity.setState((s) => ({ members: s.members.map((m) => (m.id === id ? { ...m, following: on } : m)) }));
  };
  const dismiss = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* private mode */ } setHidden(true); };

  return (
    <AnimatePresence initial={false}>
      {!hidden && items && (
        <motion.section key="suggest" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden" aria-label={t("sug.title")}>
          <div className="hairline-b pb-3">
            <div className="flex items-center gap-2 px-4 pb-2">
              <h2 className="t-section flex-1">{t("sug.title")}</h2>
              <button type="button" onClick={dismiss} aria-label={t("common.close")} className="grid size-8 place-items-center rounded-full text-muted-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"><X className="size-4" /></button>
            </div>
            <div className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto px-4 pb-1">
              {items.map(({ member: m, shared }) => {
                const on = followed.has(m.id);
                return (
                  <div key={m.id} className="flex w-36 shrink-0 snap-start flex-col items-center rounded-2xl border border-border bg-card p-3 text-center">
                    <button type="button" onClick={() => router.push(`/developers/${m.id}`)} className="flex w-full flex-col items-center outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <Avatar name={m.name} id={m.id} src={m.photoUrl ?? undefined} className="size-14" />
                      <span className="mt-2 w-full truncate text-[length:calc(0.875rem*var(--fs-scale))] font-semibold">{m.name}</span>
                      <span className="t-meta line-clamp-1 w-full">{shared.length ? shared.join(" · ") : m.role || t("sug.active")}</span>
                    </button>
                    <Button size="sm" variant={on ? "secondary" : "default"} className="mt-2.5 h-8 w-full gap-1 rounded-pill" onClick={() => toggle(m.id)} aria-pressed={on}>
                      {on ? <Check className="size-3.5" /> : <UserPlus className="size-3.5" />}{on ? t("mem.following") : t("mem.follow")}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
