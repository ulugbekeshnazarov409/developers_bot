"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheckFill, Bell, CheckCheck, HeartFill, MessageSquareFill, UserPlus } from "@/components/icons";
import { AppBar, BarButton } from "@/components/app-bar";
import { Avatar } from "@/components/kit/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { UnderlineTabs } from "@/components/kit/tabs";
import { useT, type Key } from "@/i18n";
import { timeAgo } from "@/lib/time";
import type { AppNotification, NotificationType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";

const META: Record<NotificationType, { icon: React.ReactNode; key: Key }> = {
  like: { icon: <HeartFill className="size-3" />, key: "notif.like" },
  comment: { icon: <MessageSquareFill className="size-3" />, key: "notif.comment" },
  follow: { icon: <UserPlus className="size-3" />, key: "notif.follow" },
  solved: { icon: <BadgeCheckFill className="size-3" />, key: "notif.solved" },
};

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function NotificationsView() {
  const { t } = useT();
  const router = useRouter();
  const items = useCommunity((s) => s.notifications);
  const loaded = useCommunity((s) => s.notificationsLoaded);
  const unread = useCommunity((s) => s.unread);
  const openPost = useUi((s) => s.openPost);
  const [scope, setScope] = useState<"all" | "unread">("all");
  useEffect(() => { useCommunity.getState().loadNotifications().catch(() => null); }, []);

  // Grouped by calendar day: Today / Yesterday / Earlier. (Read state is snapshotted so rows don't vanish mid-scroll.)
  const groups = useMemo(() => {
    const today = dayStart(new Date());
    const rows = scope === "unread" ? items.filter((n) => !n.read) : items;
    const g: Record<"today" | "yesterday" | "earlier", AppNotification[]> = { today: [], yesterday: [], earlier: [] };
    rows.forEach((n) => (n.createdAt >= today ? g.today : n.createdAt >= today - 86_400_000 ? g.yesterday : g.earlier).push(n));
    return g;
  }, [items, scope]);

  const open = (n: AppNotification) => { if (n.post) openPost(n.post.id); else router.push(`/developers/${n.actor.id}`); };
  const sections: [string, AppNotification[]][] = [[t("nf.today"), groups.today], [t("nf.yesterday"), groups.yesterday], [t("nf.earlier"), groups.earlier]];
  const total = groups.today.length + groups.yesterday.length + groups.earlier.length;

  return (
    <>
      <AppBar title={t("nav.notifications")} actions={unread > 0 ? <BarButton label={t("notif.markRead")} onClick={() => useCommunity.getState().markAllRead()}><CheckCheck className="size-[18px]" /></BarButton> : undefined} />
      <UnderlineTabs layoutId="nf-tabs" value={scope} onChange={(v) => setScope(v as typeof scope)} items={[{ id: "all", label: t("nf.all") }, { id: "unread", label: t("nf.unreadOnly"), count: unread || undefined }]} />
      <div className="mx-auto min-h-0 w-full max-w-[var(--feed-w)] flex-1 overflow-y-auto overscroll-contain">
        {!loaded && <div className="space-y-3 p-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>}
        {loaded && total === 0 && <div className="flex flex-col items-center gap-2 px-6 py-20 text-subtle"><Bell className="size-7" /><p className="text-text-2">{t("notif.empty")}</p></div>}
        {sections.map(([title, rows]) => rows.length > 0 && (
          <section key={title}>
            <h2 className="t-overline hairline-b bg-secondary/40 px-4 py-2">{title}</h2>
            {rows.map((n) => (
              <button key={n.id} onClick={() => open(n)} className="hairline-b flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/50">
                <span className="relative shrink-0">
                  <Avatar name={n.actor.name} id={n.actor.id} src={n.actor.photoUrl ?? undefined} className="size-9" />
                  <span className="absolute -bottom-1 -right-1 grid size-[18px] place-items-center rounded-full border border-border bg-surface text-foreground">{META[n.type].icon}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[length:calc(0.875rem*var(--fs-scale))] leading-snug", !n.read && "font-medium")}>{t(META[n.type].key, { name: n.actor.name })}</span>
                  {n.post && <span className="t-meta mt-0.5 block truncate">{n.post.title}</span>}
                  <span className="t-meta mt-0.5 block">{timeAgo(n.createdAt)}</span>
                </span>
                {!n.read && <span aria-label="unread" className="mt-1.5 size-2 shrink-0 rounded-full bg-foreground" />}
              </button>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
