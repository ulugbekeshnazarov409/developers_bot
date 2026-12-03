"use client";
import { EmptyState } from "@/components/kit/empty-state";
import { ListSkeleton } from "@/components/skeletons";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Briefcase, Flag, History, MapPin, QrCode, Settings, StarFill, UserPen } from "@/components/icons";
import { QrSheet } from "@/components/qr/qr-sheet";
import { AppBar, BarButton } from "@/components/app-bar";
import { TipSheet, type TipTarget } from "@/components/tips/tip-sheet";
import { GithubCard } from "@/components/github/github-card";
import { HighlightsRow } from "@/components/stories/highlights-row";
import { BadgesStrip } from "@/components/growth/badges-strip";
import { Avatar } from "@/components/kit/avatar";
import { Cell, Section } from "@/components/kit/cell";
import { NAV } from "@/lib/nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChipRow } from "@/components/kit/chip-row";
import { AnimatedNumber } from "@/components/animated-number";
import { useT, type Key } from "@/i18n";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import { KNOWN_ROLES } from "@/lib/onboarding-data";
import { shortDate, timeAgo } from "@/lib/time";
import type { ActivityItem, Member, Post } from "@/lib/types";
import { ActivityChart } from "./activity-chart";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { gradientCss } from "@/lib/channel-theme";
import { EditProfileSheet } from "./edit-profile-sheet";
import { PostList } from "./post-list";
import { PostRow } from "./post-card";

type Tab = "overview" | "posts" | "discussions" | "activity" | "about";
const LEVEL_KEY: Record<string, Key> = { student: "level.student.l", beginner: "level.beginner.l", junior: "level.junior.l", middle: "level.middle.l", senior: "level.senior.l", lead: "level.lead.l" };

function Stat({ label, value, className }: { label: string; value: number; className?: string }) {
  return <div className={cn("min-w-0 bg-card px-3 py-3 text-center", className)}><p className="text-[length:calc(1.125rem*var(--fs-scale))] font-semibold tabular-nums"><AnimatedNumber value={value} /></p><p className="t-meta truncate" title={label}>{label}</p></div>;
}

function Activity({ id }: { id: string }) {
  const { t } = useT();
  const openPost = useUi((s) => s.openPost);
  const [items, setItems] = useState<ActivityItem[] | null>(null);
  useEffect(() => { let live = true; api<ActivityItem[]>(`/members/${id}/activity`).then((r) => live && setItems(r)).catch(() => live && setItems([])); return () => { live = false; }; }, [id]);
  if (!items) return <ListSkeleton rows={3} media="none" />;
  if (!items.length) return <EmptyState icon={<History />} description={t("dev.noActivity")} />;
  return (
    <div className="space-y-2 px-4 pt-3">
    <ActivityChart items={items} />
    <ol className="relative py-3">
      {items.map((a) => (
        <li key={a.id} className="relative pb-5 pl-5 last:pb-0">
          <span aria-hidden className="absolute left-0 top-1.5 size-2 rounded-full border border-border-strong bg-surface" />
          <span aria-hidden className="absolute bottom-0 left-[3px] top-4 w-px bg-border" />
          <p className="t-meta">{a.type === "post" ? t("dev.posted") : t("dev.commented")} · {timeAgo(a.at)}</p>
          <button onClick={() => openPost(a.post.id)} className="mt-0.5 text-left font-medium outline-none hover:underline focus-visible:underline">{a.post.title}</button>
          {a.excerpt && <p className="mt-0.5 line-clamp-2 text-[length:calc(0.8125rem*var(--fs-scale))] text-text-2">{a.excerpt}</p>}
        </li>
      ))}
    </ol>
    </div>
  );
}

/** Developer identity page. `id` = another member, or omitted for the signed-in user ("/profile"). */
export function DeveloperProfile({ id }: { id?: string }) {
  const { t, lang } = useT();
  const router = useRouter();
  const me = useCommunity((s) => s.me);
  const members = useCommunity((s) => s.members);
  const channels = useCommunity((s) => s.channels);
  const posts = useCommunity((s) => s.posts);
  const toggleFollow = useCommunity((s) => s.toggleFollow);
  const openPost = useUi((s) => s.openPost);
  const isMe = !id || id === me?.id;
  const targetId = isMe ? me?.id : id;

  const [fetched, setFetched] = useState<Member | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [qrOpen, setQrOpen] = useState(false);
  const [tip, setTip] = useState<TipTarget | null>(null);
  const closeQr = useCallback(() => setQrOpen(false), []);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (isMe || !id) return;
    let live = true;
    api<Member>(`/members/${id}`).then((m) => live && setFetched(m)).catch(() => null);
    return () => { live = false; };
  }, [id, isMe]);

  // Live follow state comes from the store; the fetched copy supplies the rest.
  const stored = members.find((m) => m.id === id);
  const view = useMemo(() => {
    const other: Member | null = fetched ? { ...fetched, following: stored?.following ?? fetched.following } : stored ?? null;
    if (isMe && me) {
      const mine = posts.filter((p) => p.author.id === me.id);
      return { id: me.id, name: me.name, username: me.username, photoUrl: me.photoUrl, role: me.role, level: me.level, bio: me.bio, city: me.city, stack: me.stack, goals: me.goals, createdAt: me.createdAt,
        reputation: 0, followers: 0, followingCount: members.filter((m) => m.following).length, posts: mine.length, comments: 0, following: false, openToWork: me.openToWork };
    }
    return other;
  }, [isMe, me, fetched, stored, posts, members]);

  const recent = useMemo(() => posts.filter((p) => p.author.id === targetId).slice(0, 3), [posts, targetId]);
  const owned = channels.filter((c) => c.owner?.id === targetId);

  if (!view) return <><AppBar title={t("dev.title")} back /><div className="space-y-3 p-4"><Skeleton className="size-16 rounded-full" /><Skeleton className="h-5 w-40" /><Skeleton className="h-4 w-64" /></div></>;

  const role = KNOWN_ROLES.find((r) => r.id === view.role) ? t(`role.${view.role}.l` as Key) : view.role;
  const date = shortDate(view.createdAt, lang);
  const tabs = [
    { id: "overview", label: t("dev.tab.overview") }, { id: "posts", label: t("dev.tab.posts") }, { id: "discussions", label: t("dev.tab.discussions") },
    { id: "activity", label: t("dev.tab.activity") }, { id: "about", label: t("dev.tab.about") },
  ];

  return (
    <>
      <AppBar
        title={isMe ? t("nav.profile") : view.name} back={!isMe} parent={isMe ? undefined : { label: t("nav.developers"), href: "/developers" }}
        actions={<>
          {view.id && <BarButton label={t("qr.show")} onClick={() => { haptic.impact("light"); setQrOpen(true); }}><QrCode className="size-[18px]" /></BarButton>}
          {isMe && <BarButton label={t("nav.settings")} onClick={() => router.push("/settings")}><Settings className="size-[18px]" /></BarButton>}
          {!isMe && view.id && <BarButton label={t("report.action")} onClick={() => useUi.getState().openReport({ type: "user", id: view.id! })}><Flag className="size-[18px]" /></BarButton>}
        </>}
      />
      <TipSheet target={tip} onClose={() => setTip(null)} />
      {view.id && <QrSheet open={qrOpen} onClose={closeQr} person={{ id: view.id, name: view.name, username: view.username ?? null, photoUrl: view.photoUrl ?? null }} />}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-[var(--feed-w)]">
          <header className="px-3 pb-3 pt-3">
            <Card className="gap-0 overflow-hidden p-0">
            <div className="profile-banner h-28 sm:h-36" style={{ "--g": gradientCss(view.id ?? "me", 135) } as React.CSSProperties} aria-hidden />
            <div className="px-4 pb-4">
              <div className="relative -mt-10 flex items-end justify-between gap-3">
                <Avatar name={view.name} id={view.id} src={view.photoUrl ?? undefined} className="size-20 text-2xl ring-4 ring-card" />
                {isMe
                  ? <Button size="sm" variant="secondary" className="rounded-pill px-4" onClick={() => setEditing(true)}><UserPen className="size-4" /> {t("dev.edit")}</Button>
                  : (
                    <div className="flex items-center gap-2">
                      <Button size="icon-sm" variant="outline" aria-label={t("tip.action")} className="rounded-full" onClick={() => { if (view.id) setTip({ id: view.id, name: view.name, photoUrl: view.photoUrl ?? null }); }}><StarFill className="size-4 text-amber-500" /></Button>
                      <Button size="sm" variant={view.following ? "secondary" : "default"} className="rounded-pill px-4" onClick={() => { haptic.selection(); if (view.id) toggleFollow(view.id); }}>{view.following ? t("mem.following") : t("mem.follow")}</Button>
                    </div>
                  )}
              </div>
              <h2 className="t-display mt-3 break-words">{view.name}</h2>
              <p className="t-meta mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                {view.username && <span>@{view.username}</span>}{view.username && role && <span>·</span>}{role && <span className="whitespace-nowrap">{role}</span>}
                {LEVEL_KEY[view.level] && <Badge variant="outline" className="whitespace-nowrap">{t(LEVEL_KEY[view.level])}</Badge>}
                {view.openToWork && <Badge className="whitespace-nowrap rounded-pill border-transparent bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"><Briefcase className="size-3" />{t("jobs.otw")}</Badge>}
              </p>
              {view.city && <p className="t-meta mt-1 flex items-center gap-1"><MapPin className="size-3.5" />{view.city}</p>}
            {view.bio ? <p className="prose-body mt-4 text-[length:calc(0.9375rem*var(--fs-scale))]">{view.bio}</p> : isMe ? <p className="t-meta mt-4">{t("dev.noBio")}</p> : null}
            {view.stack.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{view.stack.map((s) => <Badge key={s} variant="secondary" className="rounded-pill">{s}</Badge>)}</div>}
            {(() => {
              // Rows of up to three: 3+2 for the full set, so long labels ("Kuzatuvchilar") never collide.
              const stats = [
                ...(!isMe ? [{ k: "dev.reputation", v: view.reputation }, { k: "dev.followers", v: view.followers }] : []),
                { k: "dev.following", v: view.followingCount },
                { k: "dev.tab.posts", v: view.posts },
                ...(!isMe ? [{ k: "dev.contributions", v: view.posts + view.comments }] : []),
              ] as { k: Key; v: number }[];
              const wide = stats.length === 5;
              return (
                <div className="mt-5 grid grid-cols-6 gap-px overflow-hidden rounded-2xl border border-border bg-border">
                  {stats.map((x, i) => <Stat key={x.k} label={t(x.k)} value={x.v} className={wide ? (i < 3 ? "col-span-2" : "col-span-3") : "col-span-3"} />)}
                </div>
              );
            })()}
            {isMe && (
              <Section className="mt-4 md:hidden">
                {[NAV.bookmarks, NAV.channels, NAV.events, NAV.jobs, NAV.leaderboard, NAV.settings].map((it) => (
                  <Cell key={it.id} icon={<it.icon className="size-[18px]" />} title={t(it.key)} chevron onClick={() => router.push(it.href)} />
                ))}
              </Section>
            )}
            </div>
            </Card>
          </header>

          {targetId && <HighlightsRow key={targetId} author={{ id: targetId, name: view.name, photoUrl: view.photoUrl ?? null }} isMe={isMe} />}

          <ChipRow items={tabs} value={tab} onChange={(v) => setTab(v as Tab)} label={t("nav.profile")} />

          {tab === "overview" && (
            <div>
              {targetId && <BadgesStrip memberId={targetId} isMe={isMe} />}
              {targetId && <GithubCard memberId={targetId} isMe={isMe} />}
              <h3 className="t-overline px-4 pb-1 pt-4">{t("dev.recent")}</h3>
              {recent.length === 0 ? <p className="px-4 py-8 text-text-2">{t("dev.noActivity")}</p> : recent.map((p: Post) => <PostRow key={p.id} post={p} onOpen={openPost} />)}
              {owned.length > 0 && (
                <div className="px-4 py-4">
                  <h3 className="t-overline pb-2">{t("prof.myChannels")}</h3>
                  <div className="flex flex-wrap gap-2">{owned.map((c) => <Link key={c.id} href={`/channels/${c.id}`} className="rounded-pill border border-border bg-card px-3 py-1.5 text-[length:calc(0.8125rem*var(--fs-scale))] hover:bg-secondary">{c.name}</Link>)}</div>
                </div>
              )}
            </div>
          )}
          {tab === "posts" && targetId && <div className="flex min-h-[60vh] flex-col"><PostList feed={`author:${targetId}`} empty={t("prof.noPosts")} className="flex-1" /></div>}
          {tab === "discussions" && targetId && <div className="flex min-h-[60vh] flex-col"><PostList feed={`author:${targetId}`} filter={(p) => p.kind !== "article"} empty={t("dev.noActivity")} className="flex-1" /></div>}
          {tab === "activity" && targetId && <Activity id={targetId} />}
          {tab === "about" && (
            <dl className="mx-3 mb-4 divide-y divide-border rounded-2xl border border-border bg-card px-4">
              {[
                [t("dev.location"), view.city || t("prof.notSet")], [t("ob.role"), role || t("prof.notSet")], [t("dev.level"), LEVEL_KEY[view.level] ? t(LEVEL_KEY[view.level]) : view.level],
                [t("dev.stack"), view.stack.join(", ") || t("prof.notSet")], [t("dev.interests"), view.goals.map((g) => t(`goal.${g}.l` as Key)).join(", ") || t("prof.notSet")], [t("dev.joined", { date }), ""],
              ].map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-6 py-3"><dt className="t-meta">{k}</dt><dd className="text-right text-[length:calc(0.875rem*var(--fs-scale))]">{v}</dd></div>)}
            </dl>
          )}
        </div>
      </div>
      {isMe && me && <EditProfileSheet me={me} open={editing} onClose={() => setEditing(false)} />}
    </>
  );
}
