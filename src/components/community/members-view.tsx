"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, Search, Star, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";
import { gradientCss } from "@/lib/channel-theme";
import { haptic } from "@/lib/haptics";
import { useCommunity } from "@/store/community-store";
import { AppBar, BarButton } from "@/components/app-bar";

const BANNERS = ["general", "ai", "mobile", "showcase", "qa", "jobs", "resources"];

export function MembersView() {
  const { t } = useT();
  const { members, toggleFollow } = useCommunity();
  const initial = useSearchParams().get("q") ?? "";
  const [q, setQ] = useState(initial);
  const [searching, setSearching] = useState(!!initial);
  const needle = q.trim().toLowerCase();
  const ranked = [...members].sort((a, b) => b.reputation - a.reputation);
  const list = ranked.filter((m) => !needle || [m.name, m.role, m.city, ...m.stack].some((x) => x.toLowerCase().includes(needle)));

  return (
    <>
      <AppBar
        title={<>{t("mem.title")} <span className="text-[13px] font-normal text-muted-foreground">{members.length}</span></>}
        actions={<BarButton label={t("mem.search")} onClick={() => { setSearching((v) => !v); if (searching) setQ(""); }}>{searching ? <X className="size-5" /> : <Search className="size-5" />}</BarButton>}
      />
      <AnimatePresence initial={false}>
        {(searching || q) && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="shrink-0 overflow-hidden px-4">
            <label className="card-surface my-2.5 flex h-10 items-center gap-2 rounded-xl px-3 text-muted-foreground">
              <Search className="size-4" />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("mem.search")} className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-foreground outline-none placeholder:text-muted-foreground" />
            </label>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain pb-6 pt-3">
        {!needle && ranked.length > 0 && (
          <section>
            <h2 className="px-5 pb-2 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">{t("mem.top")}</h2>
            <div className="flex gap-4 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
              {ranked.slice(0, 8).map((m, i) => (
                <motion.div key={m.id} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 20, delay: i * 0.05 }} className="flex w-16 shrink-0 flex-col items-center gap-1.5">
                  <span className="relative rounded-full p-[2.5px]" style={{ background: gradientCss(BANNERS[i % BANNERS.length]) }}>
                    <span className="block rounded-full bg-background p-[2px]"><Avatar name={m.name} id={m.id} src={m.photoUrl ?? undefined} className="size-[54px] text-xl" /></span>
                    {i < 3 && <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-amber-400 text-[11px] font-bold text-black ring-2 ring-background">{i + 1}</span>}
                  </span>
                  <span className="w-full truncate text-center text-[11.5px] font-medium">{m.name.split(" ")[0]}</span>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        <div className="space-y-3 px-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {list.map((m, i) => (
              <motion.div
                key={m.id} layout
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 380, damping: 30, delay: Math.min(i, 6) * 0.04 }}
                className="card-surface overflow-hidden rounded-[1.375rem]"
              >
                <div className="h-10" style={{ background: gradientCss(BANNERS[i % BANNERS.length], 120) }} />
                <div className="px-4 pb-4">
                  <div className="-mt-6 flex items-end justify-between">
                    <span className="rounded-full bg-card p-[3px]"><Avatar name={m.name} id={m.id} src={m.photoUrl ?? undefined} className="size-12 text-lg" /></span>
                    <Button size="sm" variant={m.following ? "secondary" : "default"} onClick={() => { haptic.selection(); toggleFollow(m.id); }}>
                      {m.following ? t("mem.following") : t("mem.follow")}
                    </Button>
                  </div>
                  <p className="mt-2 flex items-center gap-1 text-[16.5px] font-bold leading-tight tracking-tight">{m.name}{m.reputation > 2000 && <BadgeCheck className="size-4 text-primary" />}</p>
                  <p className="text-[13px] text-muted-foreground">{m.role || "Developer"}{m.city ? ` · ${m.city}` : ""}</p>
                  {m.bio && <p className="mt-2 text-[14px] leading-snug">{m.bio}</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {m.stack.map((s) => <Badge key={s} className="rounded-md px-2 py-0.5">{s}</Badge>)}
                    <span className="ml-auto flex items-center gap-1 text-[12px] font-semibold text-amber-500"><Star className="size-3.5 fill-current" /> {m.reputation}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {list.length === 0 && <p className="py-16 text-center text-[15px] text-muted-foreground">{t("mem.empty")}</p>}
        </div>
      </div>
    </>
  );
}
