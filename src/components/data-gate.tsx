"use client";
import { useEffect } from "react";
import { WifiOff } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { PostSkeleton } from "@/components/community/post-list";
import { Skeleton } from "@/components/ui/skeleton";
import { useDelayed } from "@/hooks/use-delayed";
import { useT, type Key } from "@/i18n";
import { useCommunity } from "@/store/community-store";

/** Loads community data once; shows skeletons while loading and a retry state on failure. */
export function DataGate({ children }: { children: React.ReactNode }) {
  const { t } = useT();
  const status = useCommunity((s) => s.status);
  const error = useCommunity((s) => s.error);
  const load = useCommunity((s) => s.load);

  useEffect(() => { if (useCommunity.getState().status === "idle") load(); }, [load]);

  // Keep the unread badge fresh while the app is visible.
  useEffect(() => {
    if (status !== "ready") return;
    const tick = () => { if (document.visibilityState === "visible") useCommunity.getState().refreshUnread(); };
    const id = setInterval(tick, 20_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [status]);

  const showSkeleton = useDelayed(status !== "ready" && status !== "error");
  if (status === "ready") return <>{children}</>;
  if (status === "error") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <WifiOff className="size-10 text-muted-foreground" />
        <p className="text-[length:calc(1.0625rem*var(--fs-scale))] font-semibold">{t("err.load")}</p>
        <p className="text-[length:calc(0.875rem*var(--fs-scale))] text-muted-foreground">{error?.startsWith("err.") ? t(error as Key) : error}</p>
        <Button onClick={() => load()}>{t("err.retry")}</Button>
      </div>
    );
  }
  if (!showSkeleton) return <div className="flex-1" aria-busy="true" />;
  return (
    <div className="flex flex-1 flex-col overflow-hidden" role="status" aria-busy="true" aria-label={t("common.loading")}>
      <div className="flex h-11 items-center gap-3 border-b border-border px-4 md:h-[52px]"><Skeleton className="h-4 w-24" /><Skeleton className="ml-auto size-8 rounded-md" /></div>
      <div className="flex gap-4 border-b border-border px-4 py-3">{[56, 72, 48, 64].map((w) => <Skeleton key={w} className="h-6 rounded-pill" style={{ width: w }} />)}</div>
      <div className="mx-auto w-full max-w-[var(--feed-w)]"><PostSkeleton rows={4} /></div>
    </div>
  );
}
