"use client";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import { useT } from "@/i18n";
import type { NavItem } from "@/lib/nav";
import { useCommunity } from "@/store/community-store";

/**
 * The tab pressed last, applied instantly: the highlight moves on touch-down instead of waiting for the route
 * to finish rendering. Cleared as soon as the real pathname catches up (or navigation is abandoned).
 */
let pending: string | null = null;
const subs = new Set<() => void>();
const setPending = (v: string | null) => { if (pending !== v) { pending = v; subs.forEach((f) => f()); } };
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const markPending = (href: string) => setPending(href);

export const useIsActive = (item: NavItem) => {
  const path = usePathname();
  const target = useSyncExternalStore(subscribe, () => pending, () => null);
  const at = target ?? path;
  return item.match ? item.match(at) : at === item.href;
};
/** Mount once near the nav: drops the optimistic value when the route has actually changed. */
export function usePendingReset() {
  const path = usePathname();
  useEffect(() => { setPending(null); }, [path]);
}

/** Unread badge shared by sidebar + bottom bar. */
export function UnreadDot({ className }: { className?: string }) {
  const unread = useCommunity((s) => s.unread);
  if (!unread) return null;
  return <span aria-label={`${unread}`} className={cn("grid min-w-[16px] place-items-center rounded-pill bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground tabular-nums", className)}>{unread > 99 ? "99+" : unread}</span>;
}

/** Sidebar row (desktop). */
export function SidebarLink({ item }: { item: NavItem }) {
  const { t } = useT();
  const active = useIsActive(item);
  const Icon = active ? item.activeIcon : item.icon;
  return (
    <Link
      href={item.href} prefetch aria-current={active ? "page" : undefined} onClick={() => !active && haptic.selection()}
      title={t(item.key)} aria-label={t(item.key)} className={cn("group relative flex h-9 items-center justify-center gap-2.5 rounded-md px-2.5 sb-open:justify-start text-[length:calc(0.84375rem*var(--fs-scale))] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", active ? "text-foreground" : "text-text-2 hover:bg-secondary hover:text-foreground")}
    >
      {active && <motion.span layoutId="side-active" className="absolute inset-0 rounded-md border border-border bg-surface shadow-[var(--shadow-1)]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
      {active && <span aria-hidden className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r-full bg-primary" />}
      <Icon className={cn("relative size-[18px]", active && "text-primary")} />
      <span className="relative hidden flex-1 truncate sb-open:block">{t(item.key)}</span>
      {item.id === "notifications" && <UnreadDot className="absolute right-1 top-0 sb-open:relative sb-open:right-auto sb-open:top-auto" />}
    </Link>
  );
}
