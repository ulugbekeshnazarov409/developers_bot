"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useChannelText, useT } from "@/i18n";
import { Avatar } from "@/components/kit/avatar";
import { shortDate } from "@/lib/time";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { ChannelIcon } from "./channel-icon";

function RailSection({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  const { t } = useT();
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between"><h2 className="t-overline">{title}</h2>{href && <Link href={href} className="t-meta hover:text-foreground">{t("common.viewAll")}</Link>}</div>
      {children}
    </section>
  );
}

/** Desktop-only context rail: real data only (tags from posts, unjoined channels, upcoming events, recent authors). */
export function RightRail({ onTag }: { onTag?: (tag: string) => void }) {
  const { t, lang } = useT();
  const chText = useChannelText();
  const explore = useCommunity((s) => s.explore);
  const channels = useCommunity((s) => s.channels);
  const events = useCommunity((s) => s.events);
  const openChannel = useUi((s) => s.openChannel);
  useEffect(() => { useCommunity.getState().loadExplore(); }, []);

  const suggested = channels.filter((c) => !c.joined).sort((a, b) => b.members - a.members).slice(0, 4);
  const upcoming = events.slice(0, 3);

  return (
    <aside className="hairline-l hidden w-80 shrink-0 space-y-6 overflow-y-auto p-5 xl:block" aria-label={t("rail.trending")}>
      {explore && explore.tags.length > 0 && (
        <RailSection title={t("rail.trending")} href="/explore">
          <div className="flex flex-wrap gap-1.5">
            {explore.tags.slice(0, 10).map((x) => (
              <button key={x.tag} onClick={() => onTag?.(x.tag)} className="rounded-sm border border-border px-2 py-1 font-mono text-[length:calc(0.75rem*var(--fs-scale))] text-text-2 transition-colors hover:bg-secondary hover:text-foreground">#{x.tag}<span className="ml-1 text-subtle">{x.count}</span></button>
            ))}
          </div>
        </RailSection>
      )}
      {suggested.length > 0 && (
        <RailSection title={t("rail.recommended")} href="/channels">
          <ul className="space-y-0.5">
            {suggested.map((c) => (
              <li key={c.id}><button onClick={() => openChannel(c.id)} className="flex w-full items-center gap-2.5 rounded-md px-1.5 py-1.5 text-left hover:bg-secondary">
                <span className="grid size-7 place-items-center rounded-md border border-border text-text-2"><ChannelIcon id={c.id} className="size-4" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[length:calc(0.8125rem*var(--fs-scale))] font-medium">{chText.name(c.id, c.name)}</span><span className="t-meta block">{t("ch.members", { n: c.members })}</span></span>
              </button></li>
            ))}
          </ul>
        </RailSection>
      )}
      {upcoming.length > 0 && (
        <RailSection title={t("rail.upcoming")} href="/events">
          <ul className="space-y-2.5">
            {upcoming.map((e) => (
              <li key={e.id} className="flex gap-3"><span className="w-12 shrink-0 font-mono text-[length:calc(0.6875rem*var(--fs-scale))] uppercase text-subtle">{shortDate(e.date, lang)}</span><span className="min-w-0"><span className="block truncate text-[length:calc(0.8125rem*var(--fs-scale))] font-medium">{e.title}</span><span className="t-meta block truncate">{e.place}</span></span></li>
            ))}
          </ul>
        </RailSection>
      )}
      {explore && explore.active.length > 0 && (
        <RailSection title={t("rail.active")} href="/developers">
          <ul className="space-y-0.5">
            {explore.active.slice(0, 5).map((m) => (
              <li key={m.id}><Link href={`/developers/${m.id}`} className="flex items-center gap-2.5 rounded-md px-1.5 py-1.5 hover:bg-secondary">
                <Avatar name={m.name} id={m.id} src={m.photoUrl ?? undefined} className="size-7" />
                <span className="min-w-0"><span className="block truncate text-[length:calc(0.8125rem*var(--fs-scale))] font-medium leading-tight">{m.name}</span><span className="t-meta block truncate leading-tight">{m.role || "Developer"}</span></span>
              </Link></li>
            ))}
          </ul>
        </RailSection>
      )}
    </aside>
  );
}
