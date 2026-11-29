"use client";
import { useEffect } from "react";
import { motion } from "motion/react";
import { Bell, CheckCheck, Heart, MessageCircle, UserPlus, BadgeCheck } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT, type Key } from "@/i18n";
import { timeAgo } from "@/lib/time";
import type { NotificationType } from "@/lib/types";
import { useCommunity } from "@/store/community-store";

const META: Record<NotificationType, { icon: React.ReactNode; tone: string; key: Key }> = {
  like: { icon: <Heart className="size-3.5 fill-current" />, tone: "bg-rose-500", key: "notif.like" },
  comment: { icon: <MessageCircle className="size-3.5 fill-current" />, tone: "bg-primary", key: "notif.comment" },
  follow: { icon: <UserPlus className="size-3.5" />, tone: "bg-emerald-500", key: "notif.follow" },
  solved: { icon: <BadgeCheck className="size-3.5" />, tone: "bg-amber-500", key: "notif.solved" },
};

export function NotificationsSheet({ open, onClose, onOpenPost }: { open: boolean; onClose: () => void; onOpenPost: (id: string) => void }) {
  const { t } = useT();
  const items = useCommunity((s) => s.notifications);
  const unread = useCommunity((s) => s.unread);
  const loaded = useCommunity((s) => s.notificationsLoaded);
  const { loadNotifications, markAllRead } = useCommunity();
  useBackButton(open ? onClose : null);

  useEffect(() => { if (open) loadNotifications().catch(() => null); }, [open, loadNotifications]);

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        <div className="space-y-4 px-4 pb-4 pt-2">
          <div className="flex items-center justify-between">
            <DrawerTitle className="text-[22px] font-bold tracking-tight">{t("notif.title")}</DrawerTitle>
            {unread > 0 && <Button size="sm" variant="secondary" onClick={markAllRead}><CheckCheck className="size-4" /> {t("notif.markRead")}</Button>}
          </div>

          {!loaded && <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full rounded-2xl" />)}</div>}
          {loaded && items.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
              <Bell className="size-10 opacity-50" /><p className="text-[15px]">{t("notif.empty")}</p>
            </div>
          )}
          <div className="space-y-2">
            {items.map((n, i) => {
              const m = META[n.type];
              return (
                <motion.button
                  key={n.id} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 8) * 0.03, type: "spring", stiffness: 400, damping: 30 }}
                  onClick={() => { if (n.post) { onClose(); onOpenPost(n.post.id); } }}
                  className="card-surface flex w-full items-center gap-3 rounded-2xl p-3 text-left active:scale-[0.99]"
                >
                  <span className="relative shrink-0">
                    <Avatar name={n.actor.name} id={n.actor.id} src={n.actor.photoUrl ?? undefined} className="size-11" />
                    <span className={`absolute -bottom-1 -right-1 grid size-[22px] place-items-center rounded-full text-white ring-2 ring-card ${m.tone}`}>{m.icon}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] leading-snug">{t(m.key, { name: n.actor.name })}</span>
                    {n.post && <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">{n.post.title}</span>}
                    <span className="mt-0.5 block text-[12px] text-muted-foreground">{timeAgo(n.createdAt)}</span>
                  </span>
                  {!n.read && <span aria-label="unread" className="size-2.5 shrink-0 rounded-full bg-primary" />}
                </motion.button>
              );
            })}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
