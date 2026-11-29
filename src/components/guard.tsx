"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import type { Me } from "@/lib/types";
import { useRouter } from "next/navigation";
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

  // New device / cleared storage: ask the server before deciding the user is new (avoids a bogus onboarding flash).
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    if (!hydrated || onboarded) return;
    let live = true;
    api<Me>("/me")
      .then((me) => { if (live && me.onboarded) complete({ name: me.name, role: me.role, stack: me.stack, level: me.level, goals: me.goals, tone: me.tone, language: me.language }); })
      .catch(() => {})
      .finally(() => { if (live) setRestored(true); });
    return () => { live = false; };
  }, [hydrated, onboarded, complete]);

  const settled = hydrated && (onboarded || restored);
  useEffect(() => {
    if (!settled) return;
    if (mode === "root") router.replace(onboarded ? "/home" : "/onboarding");
    if (mode === "app" && !onboarded) router.replace("/onboarding");
    if (mode === "onboarding" && onboarded) router.replace("/home");
  }, [settled, onboarded, mode, router]);

  const ready = settled && (mode === "root" ? false : mode === "app" ? onboarded : true);
  if (!ready) {
    // Persisted state hydrates in a few ms: render an empty frame instead of a spinner that would flash.
    return <AppShell aria-busy="true" />;
  }
  return <>{children}</>;
}
