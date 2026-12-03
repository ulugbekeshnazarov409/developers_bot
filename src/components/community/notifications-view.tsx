"use client";
import { motion } from "motion/react";
import { EASE } from "@/components/motion/reveal";
import { EmptyState } from "@/components/kit/empty-state";
import { ListSkeleton } from "@/components/skeletons";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheckFill, Bell, CheckCheck, HeartFill, MessageSquareFill, StarFill, UserPlus } from "@/components/icons";
import { AppBar, BarButton } from "@/components/app-bar";
import { Avatar } from "@/components/kit/avatar";
import { ChipRow } from "@/components/kit/chip-row";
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
  tip: { icon: <StarFill className="size-3" />, key: "notif.tip" },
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
      <ChipRow value={scope} onChange={(v) => setScope(v as typeof scope)} items={[{ id: "all", label: t("nf.all") }, { id: "unread", label: t("nf.unreadOnly"), count: unread || undefined }]} />
      <div className="mx-auto min-h-0 w-full max-w-[var(--feed-w)] flex-1 overflow-y-auto overscroll-contain">
        {!loaded && <ListSkeleton rows={6} />}
        {loaded && total === 0 && <EmptyState className="py-20" icon={<Bell />} description={t("notif.empty")} />}
        {sections.map(([title, rows]) => rows.length > 0 && (
          <section key={title}>
            <h2 className="px-4 pb-1 pt-4 text-[length:calc(0.9375rem*var(--fs-scale))] font-semibold text-muted-foreground">{title}</h2>
            {rows.map((n, i) => (
              <motion.button key={n.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE, delay: Math.min(i, 8) * 0.04 }} onClick={() => open(n)} className="hairline-b flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-secondary/50">
                <span className="relative shrink-0">
                  <Avatar name={n.actor.name} id={n.actor.id} src={n.actor.photoUrl ?? undefined} className="size-11" />
                  <span className="absolute -bottom-1 -right-1 grid size-[20px] place-items-center rounded-full border border-border bg-surface text-foreground">{META[n.type].icon}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[length:calc(0.9375rem*var(--fs-scale))] leading-snug", !n.read && "font-semibold")}>{t(META[n.type].key, { name: n.actor.name })}</span>
                  {n.post && <span className="t-meta mt-0.5 block truncate">{n.post.title}</span>}
                  <span className="t-meta mt-0.5 block">{timeAgo(n.createdAt)}</span>
                </span>
                {!n.read && <span aria-label="unread" className="mt-2 size-2.5 shrink-0 rounded-pill bg-primary" />}
              </motion.button>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
