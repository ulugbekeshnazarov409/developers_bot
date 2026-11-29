"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "@/components/icons";
import { AppBar } from "@/components/app-bar";
import { TabsBar } from "@/components/ui/tabs";
import { useT } from "@/i18n";
import { useCommunity } from "@/store/community-store";
import { DeveloperRow } from "./developer-row";

export function DevelopersView() {
  const { t } = useT();
  const members = useCommunity((s) => s.members);
  const [q, setQ] = useState(useSearchParams().get("q") ?? "");
  const [sort, setSort] = useState<"reputation" | "followers" | "recent">("reputation");

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = members.filter((m) => !needle || [m.name, m.role, m.city, m.username ?? "", ...m.stack].some((x) => x.toLowerCase().includes(needle)));
    return rows.sort((a, b) => (sort === "reputation" ? b.reputation - a.reputation : sort === "followers" ? b.followers - a.followers : b.createdAt - a.createdAt));
  }, [members, q, sort]);

  return (
    <>
      <AppBar title={<>{t("dev.title")} <span className="t-meta font-normal">{members.length}</span></>} />
      <div className="hairline-b flex flex-wrap items-center gap-2 px-4 py-2.5">
        <label className="flex h-9 min-w-0 flex-1 basis-48 items-center gap-2 rounded-md border border-border bg-surface px-2.5 text-subtle focus-within:border-foreground/50">
          <Search className="size-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("mem.search")} aria-label={t("mem.search")} className="h-full min-w-0 flex-1 bg-transparent text-[length:calc(0.875rem*var(--fs-scale))] text-foreground outline-none placeholder:text-subtle" />
        </label>
        <TabsBar layoutId="dev-sort" className="w-full sm:w-72" value={sort} onChange={(v) => setSort(v as typeof sort)} items={[{ id: "reputation", label: t("ex.sort.reputation") }, { id: "followers", label: t("dev.followers") }, { id: "recent", label: t("ex.sort.recent") }]} />
      </div>
      <div className="mx-auto min-h-0 w-full max-w-[var(--feed-w)] flex-1 overflow-y-auto overscroll-contain">
        {list.map((m) => <DeveloperRow key={m.id} m={m} />)}
        {list.length === 0 && <p className="px-6 py-16 text-center text-text-2">{t("mem.empty")}</p>}
      </div>
    </>
  );
}
