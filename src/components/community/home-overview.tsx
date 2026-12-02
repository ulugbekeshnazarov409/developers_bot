"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Bell, CalendarDays, HelpCircle, Pencil, Users } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useT, type Key } from "@/i18n";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/time";
import type { AppNotification, Member } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";

const greetingKey = (h: number): Key => (h < 5 ? "dash.night" : h < 12 ? "dash.morning" : h < 18 ? "dash.afternoon" : "dash.evening");

/** The signed-in user's public stats, fetched once per mount (real numbers from /members/:id). */
function useMyStats(id: string | undefined) {
  const [stats, setStats] = useState<Member | null>(null);
  useEffect(() => {
    if (!id) return;
    let live = true;
    api<Member>(`/members/${id}`).then((m) => live && setStats(m)).catch(() => null);
    return () => { live = false; };
  }, [id]);
  return stats;
}

/**
 * Personal dashboard header above the "For you" feed: greeting, quick actions, the user's own numbers and
 * the latest notifications. Everything shown comes from the API — nothing is estimated or simulated.
 */
export function HomeOverview() {
  const { t, lang } = useT();
  const me = useCommunity((s) => s.me);
  const unread = useCommunity((s) => s.unread);
  const notifications = useCommunity((s) => s.notifications);
  const loaded = useCommunity((s) => s.notificationsLoaded);
  const joined = useCommunity((s) => s.channels.filter((c) => c.joined).length);
  const going = useCommunity((s) => s.events.filter((e) => e.rsvp).length);
  const stats = useMyStats(me?.id);
  const [hour] = useState(() => new Date().getHours());

  useEffect(() => { if (!useCommunity.getState().notificationsLoaded) useCommunity.getState().loadNotifications().catch(() => null); }, []);
  if (!me) return null;

  const first = me.name.split(" ")[0];
  const openComposer = useUi.getState().openComposer;
  const actions = [
    { id: "post", label: t("cmd.newPost"), icon: Pencil, onClick: () => openComposer(), primary: true },
    { id: "ask", label: t("dash.ask"), icon: HelpCircle, onClick: () => openComposer("qa") },
    { id: "people", label: t("dash.findDevs"), icon: Users, href: "/developers" },
    { id: "events", label: t("nav.events"), icon: CalendarDays, href: "/events" },
  ];
  const tiles: { key: Key; value: number | undefined; href: string }[] = [
    { key: "dash.reputation", value: stats?.reputation, href: "/profile" },
    { key: "dash.posts", value: stats?.posts, href: "/profile" },
    { key: "dash.followers", value: stats?.followers, href: "/profile" },
    { key: "dash.channels", value: joined, href: "/channels" },
  ];
  const recent = notifications.slice(0, 3);

  return (
    <section aria-labelledby="dash-hello" className="px-4 pb-2 pt-5 md:px-4 md:pt-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="t-meta capitalize" suppressHydrationWarning>{new Date().toLocaleDateString(lang === "uz" ? "uz-UZ" : lang, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h2 id="dash-hello" className="heading mt-1 text-[length:calc(1.5rem*var(--fs-scale)*var(--hs))] font-semibold leading-tight tracking-[-0.02em] md:text-[length:calc(1.75rem*var(--fs-scale)*var(--hs))]">
            {t(greetingKey(hour))}, {first}
          </h2>
          <p className="mt-1 text-[length:calc(0.875rem*var(--fs-scale))] text-text-2">
            {unread > 0 ? <Link href="/notifications" className="font-medium text-primary-text hover:underline">{t("dash.unread", { n: unread })}</Link> : t("dash.caughtUp")}
            {going > 0 && <> · {t("dash.going", { n: going })}</>}
          </p>
        </div>
      </div>

      {/* quick actions: horizontal scroller on phones, a row on larger screens */}
      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 no-scrollbar">
        {actions.map((a, i) => {
          const cls = cn("inline-flex h-9 shrink-0 items-center gap-2 rounded-md border px-3 text-[length:calc(0.8125rem*var(--fs-scale))] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
            a.primary ? "border-transparent bg-primary text-primary-foreground hover:brightness-110" : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-fill");
          const body = <><a.icon className="size-4" />{a.label}</>;
          return (
            <motion.span key={a.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03, duration: 0.2 }} className="shrink-0">
              {a.href ? <Link href={a.href} className={cls}>{body}</Link> : <button type="button" onClick={a.onClick} className={cls}>{body}</button>}
            </motion.span>
          );
        })}
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <dl className="grid grid-cols-4 overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--shadow-1)]">
          {tiles.map((x, i) => (
            <Link key={x.key} href={x.href} className={cn("group px-3 py-3 outline-none transition-colors hover:bg-fill focus-visible:bg-fill md:px-4", i > 0 && "border-l border-border")}>
              <dt className="truncate text-[length:calc(0.75rem*var(--fs-scale))] text-text-2">{t(x.key)}</dt>
              <dd className="mt-1 font-mono text-[length:calc(1.25rem*var(--fs-scale))] font-semibold tabular-nums tracking-tight">
                {x.value === undefined ? <Skeleton className="h-6 w-8" /> : x.value.toLocaleString()}
              </dd>
            </Link>
          ))}
        </dl>

        <div className="rounded-lg border border-border bg-surface shadow-[var(--shadow-1)]">
          <div className="flex items-center justify-between px-3.5 pt-2.5">
            <h3 className="t-overline">{t("dash.activity")}</h3>
            <Link href="/notifications" className="t-meta inline-flex items-center gap-1 hover:text-foreground">{t("common.viewAll")}<ArrowRight className="size-3" /></Link>
          </div>
          <ul className="px-1.5 pb-1.5 pt-1">
            {!loaded && [0, 1].map((i) => <li key={i} className="flex items-center gap-2.5 px-2 py-2"><Skeleton className="size-6 rounded-full" /><Skeleton className="h-3 flex-1" /></li>)}
            {loaded && recent.length === 0 && <li className="flex items-center gap-2 px-2 py-3 text-[length:calc(0.8125rem*var(--fs-scale))] text-text-2"><Bell className="size-4 text-subtle" />{t("dash.noActivity")}</li>}
            {recent.map((n) => <ActivityRow key={n.id} n={n} />)}
          </ul>
        </div>
      </div>
    </section>
  );
}

const VERB: Record<AppNotification["type"], Key> = { like: "dash.n.like", comment: "dash.n.comment", follow: "dash.n.follow", solved: "dash.n.solved" };

function ActivityRow({ n }: { n: AppNotification }) {
  const { t } = useT();
  const open = () => (n.post ? useUi.getState().openPost(n.post.id) : undefined);
  const inner = (
    <>
      <Avatar name={n.actor.name} id={n.actor.id} src={n.actor.photoUrl ?? undefined} className="size-6" />
      <span className="min-w-0 flex-1 truncate text-[length:calc(0.8125rem*var(--fs-scale))]">
        <span className="font-medium">{n.actor.name}</span> <span className="text-text-2">{t(VERB[n.type])}</span>{n.post && <> <span className="text-foreground">{n.post.title}</span></>}
      </span>
      {!n.read && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-primary" />}
      <span className="t-meta shrink-0" suppressHydrationWarning>{timeAgo(n.createdAt)}</span>
    </>
  );
  const cls = "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left outline-none transition-colors hover:bg-fill focus-visible:bg-fill";
  return <li>{n.post ? <button type="button" onClick={open} className={cls}>{inner}</button> : <Link href={`/developers/${n.actor.id}`} className={cls}>{inner}</Link>}</li>;
}
