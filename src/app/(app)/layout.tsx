import { AppShell } from "@/components/app-shell";
import { DataGate } from "@/components/data-gate";
import { Guard } from "@/components/guard";
import { TabBar } from "@/components/tab-bar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Guard mode="app">
      <AppShell>
        <main className="flex min-h-0 flex-1 flex-col"><DataGate>{children}</DataGate></main>
        <TabBar />
      </AppShell>
    </Guard>
  );
}
