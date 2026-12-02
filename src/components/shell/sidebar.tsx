"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { PanelLeft, Plus } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/kit/avatar";
import { Kbd } from "@/components/ui/kbd";
import { useT } from "@/i18n";
import { SIDEBAR_FOOT, SIDEBAR_MAIN } from "@/lib/nav";
import { useCommunity } from "@/store/community-store";
import { usePrefs } from "@/store/prefs-store";
import { useUi } from "@/store/ui-store";
import { SidebarLink } from "./nav-parts";

/**
 * Desktop/tablet navigation. Width follows Settings → Appearance → Sidebar (auto: icon rail on laptops, labels on
 * wide screens). The state lives on <html data-sidebar> (set before paint), so there is no layout jump on load.
 * Phones and narrow Telegram windows use the bottom bar instead.
 */
export function Sidebar() {
  const { t } = useT();
  const me = useCommunity((s) => s.me);
  const openComposer = useUi((s) => s.openComposer);
  const ref = useRef<HTMLElement>(null);

  const toggle = () => {
    const open = (ref.current?.offsetWidth ?? 0) > 120;
    usePrefs.getState().set({ sidebar: open ? "collapsed" : "expanded" });
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b" && !e.shiftKey) { e.preventDefault(); toggle(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <aside ref={ref} className="hairline-r hidden w-[72px] shrink-0 flex-col bg-background transition-[width] duration-200 ease-out md:flex sb-open:w-60" aria-label={t("nav.sections")}>
      <div className="flex h-[52px] items-center justify-center px-4 sb-open:justify-start"><Logo text={false} className="sb-open:hidden" /><Logo className="hidden sb-open:flex" /></div>
      <div className="px-3 pb-3">
        <button onClick={() => openComposer()} aria-label={t("nav.create")} aria-keyshortcuts="N" className="group/new flex h-9 w-full items-center justify-center gap-2 rounded-md bg-primary text-[length:calc(0.84375rem*var(--fs-scale))] font-medium text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.14)] transition-[filter] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring active:brightness-95">
          <Plus className="size-4" /> <span className="hidden sb-open:inline">{t("nav.create")}</span>
          <Kbd className="ml-auto mr-1 hidden border-white/20 bg-white/15 text-primary-foreground sb-open:inline-grid">N</Kbd>
        </button>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-1">
        {SIDEBAR_MAIN.map((it) => <SidebarLink key={it.id} item={it} />)}
      </nav>
      <div className="hairline-t space-y-0.5 p-3">
        {SIDEBAR_FOOT.map((it) => <SidebarLink key={it.id} item={it} />)}
        <button type="button" onClick={toggle} aria-keyshortcuts="Control+B Meta+B" title={`${t("cmd.collapse")} / ${t("cmd.expand")} (Ctrl+B)`} aria-label={`${t("cmd.collapse")} / ${t("cmd.expand")}`}
          className="flex h-9 w-full items-center justify-center gap-2.5 rounded-md px-2.5 text-[length:calc(0.84375rem*var(--fs-scale))] text-text-2 outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sb-open:justify-start">
          <PanelLeft className="size-[18px]" /><span className="hidden flex-1 truncate text-left sb-open:block">{t("cmd.collapse")}</span>
        </button>
        {me && (
          <Link href="/profile" aria-label={me.name} className="mt-2 flex items-center justify-center gap-2.5 rounded-md p-1.5 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring sb-open:justify-start">
            <Avatar name={me.name} id={me.id} src={me.photoUrl ?? undefined} className="size-7" />
            <span className="hidden min-w-0 sb-open:block"><span className="block truncate text-[length:calc(0.8125rem*var(--fs-scale))] font-medium leading-tight">{me.name}</span><span className="t-meta block truncate leading-tight">{me.username ? `@${me.username}` : me.role}</span></span>
          </Link>
        )}
      </div>
    </aside>
  );
}
