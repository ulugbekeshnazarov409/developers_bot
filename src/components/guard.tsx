"use client";
import { useEffect, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import type { Me } from "@/lib/types";
import { useRouter } from "next/navigation";
import { Loader2 } from "@/components/icons";
import { AppShell } from "@/components/app-shell";
import { useApp } from "@/store/app-store";

/** Client-side routing guard: waits for persisted state, then redirects. */
export function Guard({ mode, children }: { mode: "root" | "onboarding" | "app"; children?: React.ReactNode }) {
  const router = useRouter();
  const onboarded = useApp((s) => s.onboarded);
  const hydrated = useSyncExternalStore(
    (cb) => useApp.persist.onFinishHydration(cb),
    () => useApp.persist.hasHydrated(),
    () => false,
  );

  const complete = useApp((s) => s.completeOnboarding);

  // New device / cleared storage: restore the profile saved on the server.
  useEffect(() => {
    if (!hydrated || onboarded || mode === "app") return;
    api<Me>("/me").then((me) => {
      if (me.onboarded) complete({ name: me.name, role: me.role, stack: me.stack, level: me.level, goals: me.goals, tone: me.tone, language: me.language });
    }).catch(() => {});
  }, [hydrated, onboarded, mode, complete]);

  useEffect(() => {
    if (!hydrated) return;
    if (mode === "root") router.replace(onboarded ? "/home" : "/onboarding");
    if (mode === "app" && !onboarded) router.replace("/onboarding");
    if (mode === "onboarding" && onboarded) router.replace("/home");
  }, [hydrated, onboarded, mode, router]);

  const ready = hydrated && (mode === "root" ? false : mode === "app" ? onboarded : true);
  if (!ready) {
    return (
      <AppShell className="items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </AppShell>
    );
  }
  return <>{children}</>;
}
