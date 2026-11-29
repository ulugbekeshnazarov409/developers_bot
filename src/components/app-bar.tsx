"use client";
import { ArrowLeft } from "@/components/icons";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n";

/** Compact 44px sticky top bar. `back` shows a back button (router.back) for detail pages. */
export function AppBar({ title, leading, actions, back, className }: { title: React.ReactNode; leading?: React.ReactNode; actions?: React.ReactNode; back?: boolean; className?: string }) {
  const router = useRouter();
  const { t } = useT();
  return (
    <header className={cn("hairline-b relative z-20 flex h-11 shrink-0 items-center gap-1.5 bg-background/80 px-3 backdrop-blur-xl", className)}>
      {back && <BarButton label={t("common.back")} onClick={() => router.back()}><ArrowLeft className="size-[18px]" /></BarButton>}
      {leading}
      <h1 className="heading min-w-0 flex-1 truncate text-[length:calc(0.9375rem*var(--fs-scale)*var(--hs))] font-semibold tracking-tight">{title}</h1>
      <div className="flex shrink-0 items-center gap-0.5">{actions}</div>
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
