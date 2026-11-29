import { cn } from "@/lib/utils";

/** Full-height frame. Adaptive: the sidebar (lg+) / bottom bar (< lg) are slotted in by the (app) layout. */
export function AppShell({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("app-frame", className)}>{children}</div>;
}
