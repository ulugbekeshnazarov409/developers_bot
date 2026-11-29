"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Search, Users } from "@/components/icons";
import { AppBar, BarButton } from "@/components/app-bar";
import { Button } from "@/components/ui/button";
import { TabsBar } from "@/components/ui/tabs";
import { useChannelText, useT } from "@/i18n";
import { haptic } from "@/lib/haptics";
import type { Channel } from "@/lib/types";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { ChannelIcon } from "./channel-icon";

export function ChannelRow({ c }: { c: Channel }) {
  const { t } = useT();
  const chText = useChannelText();
  const router = useRouter();
  const toggleJoin = useCommunity((s) => s.toggleJoin);
  return (
    <div className="hairline-b flex items-center gap-3 px-4 py-3 transition-colors hover:bg-secondary/50">
      <button onClick={() => router.push(`/channels/${c.id}`)} className="flex min-w-0 flex-1 items-center gap-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="grid size-9 shrink-0 place-items-center rounded-md border border-border bg-secondary text-text-2"><ChannelIcon id={c.id} className="size-[18px]" /></span>
        <span className="min-w-0">
          <span className="block truncate font-medium leading-tight">{chText.name(c.id, c.name)}</span>
          <span className="t-meta block truncate">{chText.desc(c.id, c.description) || "—"}</span>
          <span className="t-meta mt-0.5 flex items-center gap-2"><span className="inline-flex items-center gap-1"><Users className="size-3" />{c.members}</span><span>{t("chx.posts", { n: c.posts })}</span></span>
        </span>
      </button>
      <Button size="sm" variant={c.joined ? "secondary" : "default"} onClick={() => { haptic.selection(); toggleJoin(c.id); }}>{c.joined ? t("ch.joined") : t("ch.join")}</Button>
    </div>
  );
}

type Scope = "all" | "mine" | "owned";

export function ChannelsView() {
  const { t } = useT();
  const chText = useChannelText();
  const channels = useCommunity((s) => s.channels);
  const setChannelEditor = useUi((s) => s.setChannelEditor);
  const openChannel = useUi((s) => s.openChannel);
  const [q, setQ] = useState("");
  const [scope, setScope] = useState<Scope>("all");
  const [sort, setSort] = useState<"members" | "new">("members");
  const open = useSearchParams().get("open");
  useEffect(() => { if (open) openChannel(open); }, [open, openChannel]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return channels
      .filter((c) => (scope === "all" || (scope === "mine" ? c.joined : c.mine)) && (!needle || `${chText.name(c.id, c.name)} ${chText.desc(c.id, c.description)}`.toLowerCase().includes(needle)))
      .sort((a, b) => (sort === "members" ? b.members - a.members : 0));
  }, [channels, q, scope, sort, chText]);

  return (
    <>
      <AppBar title={t("ch.title")} actions={<BarButton label={t("chx.new")} onClick={() => setChannelEditor("new")}><Plus className="size-[18px]" /></BarButton>} />
      <div className="hairline-b space-y-2.5 px-4 py-2.5">
        <label className="flex h-9 items-center gap-2 rounded-md border border-border bg-surface px-2.5 text-subtle focus-within:border-foreground/50">
          <Search className="size-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("chx.search")} aria-label={t("chx.search")} className="h-full min-w-0 flex-1 bg-transparent text-[length:calc(0.875rem*var(--fs-scale))] text-foreground outline-none placeholder:text-subtle" />
        </label>
        <div className="flex flex-wrap gap-2">
          <TabsBar layoutId="ch-scope" className="flex-1 basis-56" value={scope} onChange={(v) => setScope(v as Scope)} items={[{ id: "all", label: t("feed.all") }, { id: "mine", label: t("chx.mine") }, { id: "owned", label: t("prof.myChannels") }]} />
          <TabsBar layoutId="ch-sort" className="basis-40" value={sort} onChange={(v) => setSort(v as typeof sort)} items={[{ id: "members", label: t("ex.sort.popular") }, { id: "new", label: t("ex.sort.recent") }]} />
        </div>
      </div>
      <div className="mx-auto min-h-0 w-full max-w-[var(--feed-w)] flex-1 overflow-y-auto overscroll-contain">
        {!channels.some((c) => c.mine) && !q && scope === "all" && (
          <button onClick={() => setChannelEditor("new")} className="hairline-b flex w-full items-center gap-3 bg-secondary/40 px-4 py-3 text-left hover:bg-secondary">
            <span className="grid size-9 place-items-center rounded-md border border-dashed border-border-strong text-text-2"><Plus className="size-4" /></span>
            <span><span className="block font-medium leading-tight">{t("chx.new")}</span><span className="t-meta block">{t("chx.hint")}</span></span>
          </button>
        )}
        {list.map((c) => <ChannelRow key={c.id} c={c} />)}
        {list.length === 0 && <p className="px-6 py-16 text-center text-text-2">{t("chx.empty")}</p>}
      </div>
    </>
  );
}
