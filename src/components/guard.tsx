"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { api, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { tNow } from "@/i18n";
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
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!hydrated || onboarded) return;
    let live = true;
    api<Me>("/me")
      .then((me) => { if (live && me.onboarded) complete({ name: me.name, role: me.role, stack: me.stack, level: me.level, goals: me.goals, directions: me.directions, headline: me.headline, tone: me.tone, language: me.language }); })
      .then(() => { if (live) { setFailed(false); setRestored(true); } })
      // Network/server error ≠ "new user": keep the user here and offer a retry instead of sending them to onboarding.
      .catch((e) => { if (live) { if (e instanceof ApiError && e.status === 401) setRestored(true); else setFailed(true); } });
    return () => { live = false; };
  }, [hydrated, onboarded, complete, attempt]);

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
    if (failed) {
      return (
        <AppShell className="flex-col items-center justify-center gap-3 px-8 text-center">
          <p className="text-text-2">{tNow("err.load")}</p>
          <Button onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>{tNow("err.retry")}</Button>
        </AppShell>
      );
    }
    return <AppShell aria-busy="true" />;
  }
  return <>{children}</>;
}
