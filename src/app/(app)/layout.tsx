import { AppOverlays } from "@/components/app-overlays";
import { AppShell } from "@/components/app-shell";
import { ConfirmProvider } from "@/components/confirm-provider";
import { DataGate } from "@/components/data-gate";
import { Guard } from "@/components/guard";
import { BottomNav } from "@/components/shell/bottom-nav";
import { PageTransition } from "@/components/motion/page-transition";
import { SkipLink } from "@/components/skip-link";
import { Sidebar } from "@/components/shell/sidebar";

/** Adaptive application shell: sidebar on large screens, docked bottom bar on phones / narrow Telegram windows. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Guard mode="app">
      <ConfirmProvider>
        <AppShell>
          <SkipLink />
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <main id="main" className="flex min-h-0 flex-1 flex-col">
              <DataGate>
                <PageTransition>{children}</PageTransition>
                <AppOverlays />
              </DataGate>
            </main>
            <BottomNav />
          </div>
        </AppShell>
      </ConfirmProvider>
    </Guard>
  );
}
