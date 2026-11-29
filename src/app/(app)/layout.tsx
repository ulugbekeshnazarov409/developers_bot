import { AppShell } from "@/components/app-shell";
import { Guard } from "@/components/guard";
import { TabBar } from "@/components/tab-bar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Guard mode="app">
      <AppShell>
        <main className="flex min-h-0 flex-1 flex-col">{children}</main>
        <TabBar />
      </AppShell>
    </Guard>
  );
}
