"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { PiBell, PiBellFill, PiChatsCircle, PiChatsCircleFill, PiCompass, PiCompassFill, PiHouse, PiHouseFill, PiUserCircle, PiUserCircleFill } from "react-icons/pi";
import { Plus, type IconType } from "@/components/icons";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import { useT } from "@/i18n";
import { BOTTOM_TABS, type NavItem } from "@/lib/nav";
import { Avatar } from "@/components/kit/avatar";
import { FLOAT_SURFACE } from "@/components/kit/floating";
import { Skeleton } from "@/components/ui/skeleton";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { UnreadDot, markPending, usePendingReset, useIsActive } from "./nav-parts";

/**
 * Tab-bar glyphs (Phosphor via react-icons): outline at rest, filled when active — the same pairing Telegram's
 * own floating tab bar uses. Destinations and links still come from `BOTTOM_TABS`.
 */
const TAB_ICONS: Record<string, [IconType, IconType]> = {
  home: [PiHouse, PiHouseFill],
  explore: [PiCompass, PiCompassFill],
  discussions: [PiChatsCircle, PiChatsCircleFill],
  notifications: [PiBell, PiBellFill],
  profile: [PiUserCircle, PiUserCircleFill],
};

/**
 * Phone tab bar (floating capsule, Telegram style): icon over a short label; the active tab sits in a soft
 * primary-tinted pill that glides between tabs. Opaque surface (no backdrop blur — expensive in Android WebView);
 * labels never wrap, so large system font sizes in Telegram still keep one row.
 */
function Tab({ item }: { item: NavItem }) {
  const { t } = useT();
  const active = useIsActive(item);
  const [Outline, Fill] = TAB_ICONS[item.id] ?? [item.icon, item.activeIcon];
  const Icon = active ? Fill : Outline;
  const me = useCommunity((s) => s.me);
  const label = t(item.short ?? item.key);
  return (
    <Link
      href={item.href} prefetch aria-current={active ? "page" : undefined} aria-label={label}
      onClick={() => { if (!active) { markPending(item.href); haptic.selection(); } }}
      className="group relative flex min-w-0 flex-1 outline-none [-webkit-tap-highlight-color:transparent]"
    >
      <span className={cn(
        "relative flex h-[3.25rem] w-full flex-col items-center justify-center gap-[3px] rounded-pill transition-colors duration-150 group-focus-visible:ring-2 group-focus-visible:ring-ring",
        active ? "text-primary" : "text-foreground group-active:bg-muted",
      )}>
        {active && <motion.span layoutId="bottom-nav-active" transition={{ type: "spring", stiffness: 420, damping: 36, mass: 0.9 }} className="absolute inset-0 rounded-pill bg-primary/12" />}
        <span className="relative grid size-[1.625rem] place-items-center transition-transform duration-200 ease-out group-active:scale-90">
          {item.id === "profile"
            ? me
              ? <Avatar name={me.name} id={me.id} src={me.photoUrl ?? undefined} className={cn("size-[1.625rem] text-[0.625rem] ring-2 ring-offset-1 ring-offset-card transition-shadow", active ? "ring-primary" : "ring-transparent")} />
              : <Skeleton className="size-[1.625rem] rounded-full" />
            : <Icon aria-hidden className="size-[1.625rem]" />}
          {item.id === "notifications" && <UnreadDot className="absolute -right-2.5 -top-1.5 h-[18px] min-w-[18px] px-[5px] text-[11px] font-bold leading-[18px] ring-2 ring-card" />}
        </span>
        <span className={cn("relative max-w-full truncate px-1 text-[0.75rem] leading-none tracking-[-0.01em]", active ? "font-semibold" : "font-medium")}>{label}</span>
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
          type="button" aria-label={t("nav.create")} data-beam-edge="fill" onClick={() => { haptic.impact("medium"); openComposer(); }}
          className="absolute -top-[4.25rem] right-7 grid size-13 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25 outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Plus className="size-6" />
        </button>
      )}
      <nav aria-label={t("nav.sections")} data-beam-edge className={cn("flex gap-0.5 rounded-pill p-1", FLOAT_SURFACE)}>
        {BOTTOM_TABS.map((it) => <Tab key={it.id} item={it} />)}
      </nav>
    </div>
  );
}
