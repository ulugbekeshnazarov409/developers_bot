"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, Search, Star } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";
import { gradientCss } from "@/lib/channel-theme";
import { haptic } from "@/lib/haptics";
import { useCommunity } from "@/store/community-store";
import { PageHeader } from "./page-header";

const BANNERS = ["general", "ai", "mobile", "showcase", "qa", "jobs", "resources"];

export function MembersView() {
  const { t } = useT();
  const { members, toggleFollow } = useCommunity();
  const [q, setQ] = useState(useSearchParams().get("q") ?? "");
  const needle = q.trim().toLowerCase();
  const ranked = [...members].sort((a, b) => b.reputation - a.reputation);
  const list = ranked.filter((m) => !needle || [m.name, m.role, m.city, ...m.stack].some((x) => x.toLowerCase().includes(needle)));

  return (
    <>
      <PageHeader title={t("mem.title")} subtitle={t("mem.sub", { n: members.length })} />
      <div className="shrink-0 px-4 pb-3">
        <label className="card-surface flex h-11 items-center gap-2.5 rounded-2xl px-3.5 text-muted-foreground">
          <Search className="size-[18px]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("mem.search")} className="h-full flex-1 bg-transparent text-[16px] text-foreground outline-none placeholder:text-muted-foreground" />
        </label>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain pb-8">
        {!needle && ranked.length > 0 && (
          <section>
            <h2 className="px-5 pb-2 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">{t("mem.top")}</h2>
            <div className="flex gap-4 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
              {ranked.slice(0, 8).map((m, i) => (
                <motion.div key={m.id} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 20, delay: i * 0.05 }} className="flex w-16 shrink-0 flex-col items-center gap-1.5">
                  <span className="relative rounded-full p-[2.5px]" style={{ background: gradientCss(BANNERS[i % BANNERS.length]) }}>
                    <span className="block rounded-full bg-background p-[2px]"><Avatar name={m.name} id={m.id} className="size-[54px] text-xl" /></span>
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
                <div className="h-14" style={{ background: gradientCss(BANNERS[i % BANNERS.length], 120) }} />
                <div className="px-4 pb-4">
                  <div className="-mt-7 flex items-end justify-between">
                    <span className="rounded-full bg-card p-[3px]"><Avatar name={m.name} id={m.id} className="size-14 text-xl" /></span>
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
