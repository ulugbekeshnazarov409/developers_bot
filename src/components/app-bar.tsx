"use client";
import Link from "next/link";
import { ArrowLeft, ChevronRight } from "@/components/icons";
import { HeaderActions } from "@/components/shell/header-actions";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n";

/**
 * Context-aware page header. Phones: compact 44px bar. Tablet/desktop: 52px with the global cluster
 * (⌘K search, notifications, theme, account) and an optional breadcrumb `parent`.
 */
export function AppBar({ title, leading, actions, back, parent, className }: { title: React.ReactNode; leading?: React.ReactNode; actions?: React.ReactNode; back?: boolean; parent?: { label: string; href: string }; className?: string }) {
  const router = useRouter();
  const { t } = useT();
  return (
    <header className={cn("relative z-20 flex h-14 shrink-0 items-center gap-1.5 bg-background px-4 md:border-b md:border-border md:h-[52px] md:gap-2 md:px-5", className)}>
      {back && <BarButton label={t("common.back")} onClick={() => router.back()}><ArrowLeft className="size-[18px]" /></BarButton>}
      {leading}
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        {parent && (
          <>
            <Link href={parent.href} className="hidden shrink-0 rounded-sm text-[length:calc(0.9375rem*var(--fs-scale))] text-text-2 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:inline">{parent.label}</Link>
            <ChevronRight aria-hidden className="hidden size-3.5 shrink-0 text-subtle md:block" />
          </>
        )}
        <h1 className="heading min-w-0 truncate text-[length:calc(1.5rem*var(--fs-scale)*var(--hs))] font-bold tracking-tight md:text-[length:calc(0.9375rem*var(--fs-scale)*var(--hs))] md:font-semibold">{title}</h1>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">{actions}</div>
      <span aria-hidden className="mx-1 hidden h-5 w-px bg-border md:block" />
      <HeaderActions />
    </header>
  );
}

/** Square-ish icon button used in app bars. */
export function BarButton({ children, label, onClick, className, pressed }: { children: React.ReactNode; label: string; onClick?: () => void; className?: string; pressed?: boolean }) {
  return (
    <button
      type="button" aria-label={label} aria-pressed={pressed} onClick={onClick}
      className={cn("relative grid size-9 place-items-center rounded-md text-text-2 outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-95", pressed && "bg-secondary text-foreground", className)}
    >
      {children}
    </button>
  );
}
