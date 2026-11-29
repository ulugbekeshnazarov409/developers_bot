import { AppOverlays } from "@/components/app-overlays";
import { AppShell } from "@/components/app-shell";
import { ConfirmProvider } from "@/components/confirm-provider";
import { DataGate } from "@/components/data-gate";
import { Guard } from "@/components/guard";
import { TabBar } from "@/components/tab-bar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Guard mode="app">
      <ConfirmProvider>
        <AppShell>
          <main className="flex min-h-0 flex-1 flex-col">
            <DataGate>
              {children}
              <AppOverlays />
            </DataGate>
          </main>
          <TabBar />
        </AppShell>
      </ConfirmProvider>
    </Guard>
  );
}
