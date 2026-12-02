"use client";
import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight, CalendarDays, MapPin } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Button } from "@/components/ui/button";
import { useChannelText, useT } from "@/i18n";
import { haptic } from "@/lib/haptics";
import { SECONDARY } from "@/lib/nav";
import { shortDate } from "@/lib/time";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { ChannelIcon } from "./channel-icon";

function Block({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  const { t } = useT();
  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="t-overline">{title}</h3>
        {href && <Link href={href} className="t-meta inline-flex items-center gap-1 py-1 hover:text-foreground">{t("common.viewAll")}<ArrowRight className="size-3" /></Link>}
      </div>
      {children}
    </section>
  );
}

/**
 * Phone/tablet home content that the desktop right rail shows on wide screens: section shortcuts, people to
 * follow, upcoming events, channels to join and trending tags. All data is live from the store / API.
 */
export function HomeDiscover({ onTag }: { onTag?: (tag: string) => void }) {
  const { t, lang } = useT();
  const chText = useChannelText();
  const meId = useCommunity((s) => s.me?.id);
  const explore = useCommunity((s) => s.explore);
  const members = useCommunity((s) => s.members);
  const channels = useCommunity((s) => s.channels);
  const events = useCommunity((s) => s.events);
  const { toggleFollow, toggleJoin } = useCommunity.getState();
  const openChannel = useUi((s) => s.openChannel);
  useEffect(() => { useCommunity.getState().loadExplore(); }, []);

  // live follow state lives in `members`; explore supplies the ranking
  const people = (explore?.active.length ? explore.active : members)
    .filter((m) => m.id !== meId).slice(0, 8)
    .map((m) => members.find((x) => x.id === m.id) ?? m);
  const toJoin = channels.filter((c) => !c.joined).sort((a, b) => b.members - a.members).slice(0, 6);
  const upcoming = events.slice(0, 2);

  return (
    <div className="space-y-6 pt-6 xl:hidden">
      <nav aria-label={t("nav.sections")} className="grid grid-cols-5 gap-1">
        {SECONDARY.map((it) => (
          <Link key={it.id} href={it.href} onClick={() => haptic.selection()} className="flex min-w-0 flex-col items-center gap-1.5 rounded-lg py-2 outline-none active:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
            <span className="grid size-11 place-items-center rounded-xl border border-border bg-card text-foreground"><it.icon className="size-5" /></span>
            <span className="max-w-full truncate px-0.5 text-[11px] font-medium text-muted-foreground">{t(it.short ?? it.key)}</span>
          </Link>
        ))}
      </nav>

      {people.length > 0 && (
        <Block title={t("rail.active")} href="/developers">
          <ul className="no-scrollbar -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1">
            {people.map((m) => (
              <li key={m.id} className="relative flex w-36 shrink-0 snap-start flex-col items-center rounded-lg border border-border bg-card p-3 text-center">
                <Avatar name={m.name} id={m.id} src={m.photoUrl ?? undefined} className="size-12" />
                <Link href={`/developers/${m.id}`} className="mt-2 w-full truncate text-sm font-medium outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring">{m.name}</Link>
                <p className="t-meta w-full truncate">{m.role || "Developer"}</p>
                <Button size="sm" variant={m.following ? "secondary" : "outline"} className="relative z-10 mt-2.5 w-full" aria-pressed={m.following} onClick={() => { haptic.selection(); toggleFollow(m.id); }}>
                  {m.following ? t("mem.following") : t("mem.follow")}
                </Button>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {upcoming.length > 0 && (
        <Block title={t("rail.upcoming")} href="/events">
          <ul className="space-y-2">
            {upcoming.map((e) => (
              <li key={e.id}>
                <Link href="/events" className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 outline-none active:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><CalendarDays className="size-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{e.title}</span>
                    <span className="t-meta flex items-center gap-1 truncate"><span className="font-mono uppercase">{shortDate(e.date, lang)}</span> · <MapPin className="size-3 shrink-0" /><span className="truncate">{e.place}</span></span>
                  </span>
                  {e.rsvp && <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">{t("ch.goingYes")}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {toJoin.length > 0 && (
        <Block title={t("rail.recommended")} href="/channels">
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {toJoin.slice(0, 3).map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-3 py-2.5">
                <button type="button" onClick={() => openChannel(c.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground"><ChannelIcon id={c.id} className="size-4" /></span>
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{chText.name(c.id, c.name)}</span><span className="t-meta block">{t("ch.members", { n: c.members })}</span></span>
                </button>
                <Button size="sm" variant="outline" onClick={() => { haptic.selection(); toggleJoin(c.id); }}>{t("ch.join")}</Button>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {explore && explore.tags.length > 0 && (
        <Block title={t("rail.trending")} href="/explore">
          <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
            {explore.tags.slice(0, 12).map((x) => (
              <button key={x.tag} type="button" onClick={() => onTag?.(x.tag)} className="h-8 shrink-0 rounded-full border border-border bg-card px-3 font-mono text-xs text-muted-foreground outline-none active:bg-muted focus-visible:ring-2 focus-visible:ring-ring">#{x.tag} <span className="text-subtle">{x.count}</span></button>
            ))}
          </div>
        </Block>
      )}

      <h3 className="t-overline border-t border-border pt-5">{t("dash.feed")}</h3>
    </div>
  );
}
