"use client";
import { useEffect } from "react";
import { WifiOff } from "@/components/icons";
import { Button } from "@/components/ui/button";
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
    const id = setInterval(tick, 45_000);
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
    <div className="flex-1 space-y-3 px-4 pt-6" aria-busy="true">
      <Skeleton className="h-9 w-44" />
      <Skeleton className="h-4 w-60" />
      <div className="flex gap-2 pt-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-24 rounded-full" />)}</div>
      {[0, 1, 2].map((i) => <Skeleton key={i} className="h-44 w-full rounded-2xl" />)}
    </div>
  );
}
