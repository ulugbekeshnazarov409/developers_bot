"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "@/components/icons";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import { useT } from "@/i18n";
import { BOTTOM_TABS, type NavItem } from "@/lib/nav";
import { useUi } from "@/store/ui-store";
import { UnreadDot, markPending, usePendingReset, useIsActive } from "./nav-parts";

/**
 * Phone tab bar: five primary destinations, one hit area per tab (icon + label move together).
 * Opaque surface (no backdrop blur — expensive in Android WebView); labels never wrap, so large system font
 * sizes in Telegram still keep one row.
 */
function Tab({ item }: { item: NavItem }) {
  const { t } = useT();
  const active = useIsActive(item);
  const Icon = active ? item.activeIcon : item.icon;
  return (
    <Link
      href={item.href} prefetch aria-current={active ? "page" : undefined}
      onClick={() => { if (!active) { markPending(item.href); haptic.selection(); } }}
      className="group relative flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 outline-none [-webkit-tap-highlight-color:transparent] focus-visible:bg-muted"
    >
      <span className={cn("relative grid h-7 w-12 place-items-center rounded-full transition-colors duration-150", active ? "bg-primary/12 text-primary" : "text-muted-foreground group-active:bg-muted")}>
        <Icon className="size-[21px]" />
        {item.id === "notifications" && <UnreadDot className="absolute -right-0.5 -top-1 ring-2 ring-background" />}
      </span>
      <span className={cn("max-w-full truncate px-0.5 text-[11px] leading-none", active ? "font-semibold text-foreground" : "font-medium text-muted-foreground")}>{t(item.short ?? item.key)}</span>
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
    <div className="relative z-30 shrink-0 md:hidden">
      {fab && (
        <button
          type="button" aria-label={t("nav.create")} onClick={() => { haptic.impact("medium"); openComposer(); }}
          className="absolute -top-[4.25rem] right-4 grid size-13 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25 outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Plus className="size-6" />
        </button>
      )}
      <nav aria-label={t("nav.sections")} className="flex border-t border-border bg-background pb-[calc(var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))]">
        {BOTTOM_TABS.map((it) => <Tab key={it.id} item={it} />)}
      </nav>
    </div>
  );
}
