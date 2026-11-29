import { Terminal } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, text = true }: { className?: string; text?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="relative grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-fuchsia-500 text-primary-foreground shadow-lg shadow-primary/40">
        <Terminal className="size-[18px]" strokeWidth={2.4} />
        <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-background bg-emerald-400" />
      </div>
      {text && <span className="text-[17px] font-semibold tracking-tight">Dev<span className="text-primary">Bot</span></span>}
    </div>
  );
}
