"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "@/components/icons";
import { AppBar } from "@/components/app-bar";
import { TabsBar } from "@/components/kit/tabs";
import { Button } from "@/components/ui/button";
import { UserPlus } from "@/components/icons";
import { api } from "@/lib/api";
import { inviteFriends } from "@/lib/share";
import type { Member } from "@/lib/types";
import { useT } from "@/i18n";
import { useCommunity } from "@/store/community-store";
import { DeveloperCard, DeveloperRow } from "./developer-row";

export function DevelopersView() {
  const { t } = useT();
  const members = useCommunity((s) => s.members);
  const hasLocation = useCommunity((s) => s.me?.locationAt != null);
  const [nearby, setNearby] = useState<Member[] | null>(null);
  const [q, setQ] = useState(useSearchParams().get("q") ?? "");
  const [sort, setSort] = useState<"reputation" | "followers" | "recent" | "nearby">("reputation");

  useEffect(() => {
    if (sort !== "nearby") return;
    let live = true;
    api<Member[]>("/members?sort=nearby").then((r) => live && setNearby(r)).catch(() => live && setNearby([]));
    return () => { live = false; };
  }, [sort]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const source = sort === "nearby" ? (nearby ?? []) : members;
    const rows = source.filter((m) => !needle || [m.name, m.role, m.city, m.username ?? "", ...m.stack].some((x) => x.toLowerCase().includes(needle)));
    if (sort === "nearby") return rows;
    return rows.sort((a, b) => (sort === "reputation" ? b.reputation - a.reputation : sort === "followers" ? b.followers - a.followers : b.createdAt - a.createdAt));
  }, [members, nearby, q, sort]);

  return (
    <>
      <AppBar title={<>{t("dev.title")} <span className="t-meta font-normal">{members.length}</span></>} />
      <div className="hairline-b"><div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-2 px-4 py-2.5 md:px-5">
        <label className="flex h-9 min-w-0 flex-1 basis-48 items-center gap-2 rounded-md border border-border bg-surface px-2.5 text-subtle focus-within:border-foreground/50">
          <Search className="size-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("mem.search")} aria-label={t("mem.search")} className="h-full min-w-0 flex-1 bg-transparent text-[length:calc(0.875rem*var(--fs-scale))] text-foreground outline-none placeholder:text-subtle" />
        </label>
        <TabsBar layoutId="dev-sort" className="w-full sm:w-auto" value={sort} onChange={(v) => setSort(v as typeof sort)} items={[{ id: "reputation", label: t("ex.sort.reputation") }, { id: "followers", label: t("dev.followers") }, { id: "recent", label: t("ex.sort.recent") }, ...(hasLocation ? [{ id: "nearby", label: t("dev.sort.nearby") }] : [])]} />
      </div></div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="md:hidden">{list.map((m) => <DeveloperRow key={m.id} m={m} />)}</div>
        <div className="mx-auto hidden w-full max-w-6xl grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-3 p-5 md:grid">{list.map((m) => <DeveloperCard key={m.id} m={m} />)}</div>
        {list.length === 0 && (
          <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
            <p className="max-w-xs text-text-2">{sort === "nearby" ? t("dev.nearbyEmpty") : members.length === 0 ? t("dev.emptyInvite") : t("mem.empty")}</p>
            {members.length === 0 && <Button onClick={inviteFriends}><UserPlus className="size-4" /> {t("dev.inviteCta")}</Button>}
          </div>
        )}
      </div>
    </>
  );
}
