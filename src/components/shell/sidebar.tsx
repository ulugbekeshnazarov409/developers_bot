"use client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/ui/avatar";
import { useT } from "@/i18n";
import { SIDEBAR_FOOT, SIDEBAR_MAIN } from "@/lib/nav";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { SidebarLink } from "./nav-parts";

/** Desktop navigation rail (≥ lg). Narrow Telegram windows use the bottom bar instead. */
export function Sidebar() {
  const { t } = useT();
  const me = useCommunity((s) => s.me);
  const openComposer = useUi((s) => s.openComposer);
  return (
    <aside className="hairline-r hidden w-60 shrink-0 flex-col bg-background lg:flex" aria-label={t("nav.sections")}>
      <div className="flex h-12 items-center px-4"><Logo /></div>
      <div className="px-3 pb-2">
        <button onClick={() => openComposer()} className="flex h-9 w-full items-center justify-center gap-2 rounded-md bg-primary text-[length:calc(0.84375rem*var(--fs-scale))] font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring">
          <Plus className="size-4" strokeWidth={2.4} /> {t("nav.create")}
        </button>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-1">
        {SIDEBAR_MAIN.map((it) => <SidebarLink key={it.id} item={it} />)}
      </nav>
      <div className="hairline-t space-y-0.5 p-3">
        {SIDEBAR_FOOT.map((it) => <SidebarLink key={it.id} item={it} />)}
        {me && (
          <Link href="/profile" className="mt-2 flex items-center gap-2.5 rounded-md p-1.5 hover:bg-secondary">
            <Avatar name={me.name} id={me.id} src={me.photoUrl ?? undefined} className="size-7" />
            <span className="min-w-0"><span className="block truncate text-[length:calc(0.8125rem*var(--fs-scale))] font-medium leading-tight">{me.name}</span>{me.username && <span className="t-meta block truncate leading-tight">@{me.username}</span>}</span>
          </Link>
        )}
      </div>
    </aside>
  );
}
