import { cn } from "@/lib/utils";

/** Full-height frame. Adaptive: the sidebar (lg+) / bottom bar (< lg) are slotted in by the (app) layout. */
export function AppShell({ children, className, ...rest }: { children?: React.ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("app-frame", className)} {...rest}>{children}</div>;
}
