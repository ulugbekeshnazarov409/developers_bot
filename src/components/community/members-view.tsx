"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MEMBERS } from "@/lib/community-data";
import { haptic } from "@/lib/haptics";
import { useCommunity } from "@/store/community-store";
import { Avatar } from "./author";
import { PageHeader } from "./page-header";

export function MembersView() {
  const { following, toggleFollow } = useCommunity();
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const list = MEMBERS.filter((m) => !needle || [m.name, m.role, m.city, ...m.stack].some((x) => x.toLowerCase().includes(needle)))
    .sort((a, b) => b.reputation - a.reputation);

  return (
    <>
      <PageHeader title="A'zolar" subtitle={`${MEMBERS.length}+ developer`} />
      <div className="shrink-0 px-4 pb-3">
        <label className="flex h-11 items-center gap-2.5 rounded-xl bg-card px-3.5 text-muted-foreground">
          <Search className="size-[18px]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ism, stack yoki shahar" className="h-full flex-1 bg-transparent text-[16px] text-foreground outline-none placeholder:text-muted-foreground" />
        </label>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pb-24">
        {list.length === 0 && <p className="py-16 text-center text-[15px] text-muted-foreground">Hech kim topilmadi</p>}
        {list.map((m) => {
          const on = following.includes(m.id);
          return (
            <div key={m.id} className="rounded-2xl bg-card p-4">
              <div className="flex items-center gap-3.5">
                <Avatar name={m.name} id={m.id} className="size-12 text-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px] font-semibold leading-tight">{m.name}</p>
                  <p className="truncate text-[13px] text-muted-foreground">{m.role} · {m.city}</p>
                </div>
                <Button size="sm" variant={on ? "secondary" : "default"} onClick={() => { haptic.selection(); toggleFollow(m.id); }}>
                  {on ? "Kuzatilmoqda" : "Kuzatish"}
                </Button>
              </div>
              <p className="mt-3 text-[14px] leading-snug text-muted-foreground">{m.bio}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {m.stack.map((s) => <span key={s} className="rounded-md bg-primary/12 px-2 py-0.5 text-[12px] font-medium text-primary">{s}</span>)}
                <span className="ml-auto text-[12px] font-medium text-muted-foreground">⭐ {m.reputation}</span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
