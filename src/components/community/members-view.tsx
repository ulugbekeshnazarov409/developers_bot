"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Search } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";
import { haptic } from "@/lib/haptics";
import { useCommunity } from "@/store/community-store";
import { PageHeader } from "./page-header";

export function MembersView() {
  const { t } = useT();
  const { members, toggleFollow } = useCommunity();
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const list = members
    .filter((m) => !needle || [m.name, m.role, m.city, ...m.stack].some((x) => x.toLowerCase().includes(needle)))
    .sort((a, b) => b.reputation - a.reputation);

  return (
    <>
      <PageHeader title={t("mem.title")} subtitle={t("mem.sub", { n: members.length })} />
      <div className="shrink-0 px-4 pb-3">
        <label className="flex h-11 items-center gap-2.5 rounded-xl bg-card px-3.5 text-muted-foreground">
          <Search className="size-[18px]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("mem.search")} className="h-full flex-1 bg-transparent text-[16px] text-foreground outline-none placeholder:text-muted-foreground" />
        </label>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pb-24">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((m, i) => (
            <motion.div
              key={m.id} layout
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 380, damping: 30, delay: Math.min(i, 6) * 0.04 }}
              className="rounded-2xl bg-card p-4"
            >
              <div className="flex items-center gap-3.5">
                <Avatar name={m.name} id={m.id} className="size-12 text-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px] font-semibold leading-tight">{m.name}</p>
                  <p className="truncate text-[13px] text-muted-foreground">{m.role || "Developer"}{m.city ? ` · ${m.city}` : ""}</p>
                </div>
                <Button size="sm" variant={m.following ? "secondary" : "default"} onClick={() => { haptic.selection(); toggleFollow(m.id); }}>
                  {m.following ? t("mem.following") : t("mem.follow")}
                </Button>
              </div>
              {m.bio && <p className="mt-3 text-[14px] leading-snug text-muted-foreground">{m.bio}</p>}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {m.stack.map((s) => <Badge key={s} className="rounded-md px-2 py-0.5">{s}</Badge>)}
                <span className="ml-auto text-[12px] font-medium text-muted-foreground">⭐ {m.reputation}</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {list.length === 0 && <p className="py-16 text-center text-[15px] text-muted-foreground">{t("mem.empty")}</p>}
      </div>
    </>
  );
}
