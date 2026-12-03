"use client";
import { Reveal } from "@/components/motion/reveal";
import { EmptyState } from "@/components/kit/empty-state";
import { SearchField } from "@/components/kit/search-field";
import { ChipRow } from "@/components/kit/chip-row";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Users } from "@/components/icons";
import { AppBar } from "@/components/app-bar";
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
      <div className="mx-auto w-full max-w-6xl">
        <SearchField className="px-4 pb-1 md:px-5" value={q} onChange={setQ} placeholder={t("mem.search")} />
        <ChipRow className="md:px-5" label={t("dev.title")} value={sort} onChange={(v) => setSort(v as typeof sort)} items={[{ id: "reputation", label: t("ex.sort.reputation") }, { id: "followers", label: t("dev.followers") }, { id: "recent", label: t("ex.sort.recent") }, ...(hasLocation ? [{ id: "nearby", label: t("dev.sort.nearby") }] : [])]} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="md:hidden">{list.map((m, i) => <Reveal key={m.id} index={i}><DeveloperRow m={m} /></Reveal>)}</div>
        <div className="mx-auto hidden w-full max-w-6xl grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-3 p-5 md:grid">{list.map((m, i) => <Reveal key={m.id} index={i}><DeveloperCard m={m} /></Reveal>)}</div>
        {list.length === 0 && (
          <EmptyState
            icon={<Users />} description={sort === "nearby" ? t("dev.nearbyEmpty") : members.length === 0 ? t("dev.emptyInvite") : t("mem.empty")}
            action={members.length === 0 ? <Button onClick={inviteFriends}><UserPlus className="size-4" /> {t("dev.inviteCta")}</Button> : undefined}
          />
        )}
      </div>
    </>
  );
}
