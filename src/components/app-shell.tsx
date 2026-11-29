import { cn } from "@/lib/utils";

/** Full-height Telegram viewport container. On desktop browsers it renders as a phone-sized preview. */
export function AppShell({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("app-frame", className)}>{children}</div>;
}
