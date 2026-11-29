"use client";
import { useEffect } from "react";
import { Loader2, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCommunity } from "@/store/community-store";

/** Loads community data once and renders loading / error states until it is ready. */
export function DataGate({ children }: { children: React.ReactNode }) {
  const status = useCommunity((s) => s.status);
  const error = useCommunity((s) => s.error);
  const load = useCommunity((s) => s.load);

  useEffect(() => { if (useCommunity.getState().status === "idle") load(); }, [load]);

  if (status === "ready") return <>{children}</>;
  if (status === "error") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <WifiOff className="size-10 text-muted-foreground" />
        <p className="text-[17px] font-semibold">Yuklab bo&apos;lmadi</p>
        <p className="text-[14px] text-muted-foreground">{error}</p>
        <Button onClick={() => load()}>Qayta urinish</Button>
      </div>
    );
  }
  return <div className="flex flex-1 items-center justify-center"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>;
}
