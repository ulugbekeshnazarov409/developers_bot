"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "@/components/icons";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import { useT } from "@/i18n";
import { BOTTOM_TABS, type NavItem } from "@/lib/nav";
import { Avatar } from "@/components/kit/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { UnreadDot, markPending, usePendingReset, useIsActive } from "./nav-parts";

/**
 * Phone tab bar (floating capsule, Telegram style): five primary destinations, icon over a short label.
 * Opaque surface (no backdrop blur — expensive in Android WebView); labels never wrap, so large system font
 * sizes in Telegram still keep one row.
 */
function Tab({ item }: { item: NavItem }) {
  const { t } = useT();
  const active = useIsActive(item);
  const Icon = active ? item.activeIcon : item.icon;
  const me = useCommunity((s) => s.me);
  const avatar = item.id === "profile" && me; // the profile tab shows the viewer instead of a generic icon
  return (
    <Link
      href={item.href} prefetch aria-current={active ? "page" : undefined} aria-label={t(item.short ?? item.key)}
      onClick={() => { if (!active) { markPending(item.href); haptic.selection(); } }}
      className="group relative flex h-[3.75rem] min-w-0 flex-1 items-center justify-center px-0.5 outline-none [-webkit-tap-highlight-color:transparent] focus-visible:bg-muted"
    >
      {/* Telegram-style: icon over a short label; the active tab gets a soft rounded highlight. */}
      <span className={cn("relative flex h-[3.25rem] w-full max-w-[5.5rem] flex-col items-center justify-center gap-0.5 rounded-full transition-colors duration-150", active ? "bg-primary/12 text-primary" : "text-muted-foreground group-hover:text-foreground group-active:bg-muted")}>
        {item.id === "profile" && !me ? <Skeleton className="size-6 rounded-full" /> : avatar
          ? <Avatar name={me.name} id={me.id} src={me.photoUrl ?? undefined} className={cn("size-6 ring-2 ring-offset-1 ring-offset-card transition-all duration-200 ease-out group-active:scale-95", active ? "ring-primary" : "ring-transparent")} />
          : <Icon className="size-6 transition-transform duration-200 ease-out group-hover:scale-110 group-active:scale-95" />}
        <span className="max-w-full truncate px-1 text-[11px] font-medium leading-none">{t(item.short ?? item.key)}</span>
        {item.id === "notifications" && <UnreadDot className="absolute right-3 top-1 ring-2 ring-card" />}
      </span>
    </Link>
  );
}

/** Routes where writing is the natural next step get a floating "new post" button above the tab bar. */
const FAB_ROUTES = ["/home", "/discussions", "/channels"];

export function BottomNav() {
  const { t } = useT();
  const path = usePathname();
  const openComposer = useUi((s) => s.openComposer);
  usePendingReset();
  const fab = FAB_ROUTES.some((r) => path === r || path.startsWith(r + "/"));
  return (
    <div className="relative z-30 shrink-0 px-3 pb-[calc(0.5rem+var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))] md:hidden">
      {fab && (
        <button
          type="button" aria-label={t("nav.create")} onClick={() => { haptic.impact("medium"); openComposer(); }}
          className="absolute -top-[4.75rem] right-7 grid size-13 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25 outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Plus className="size-6" />
        </button>
      )}
      <nav aria-label={t("nav.sections")} className="flex rounded-full border border-border bg-card p-1 shadow-lg shadow-black/10">
        {BOTTOM_TABS.map((it) => <Tab key={it.id} item={it} />)}
      </nav>
    </div>
  );
}
