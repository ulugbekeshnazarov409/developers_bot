"use client";
import { BookOpen, Brain, Briefcase, Hash, HelpCircle, MessageCircle, Rocket, Smartphone, type LucideIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { gradientCss } from "@/lib/channel-theme";
import { useCommunity } from "@/store/community-store";

const ICONS: Record<string, LucideIcon> = {
  general: MessageCircle, qa: HelpCircle, showcase: Rocket, mobile: Smartphone, ai: Brain, jobs: Briefcase, resources: BookOpen,
};

/** Built-in channels use line icons; user-created channels show their chosen emoji. */
export function ChannelIcon({ id, className }: { id: string; className?: string }) {
  const emoji = useCommunity((s) => s.channels.find((c) => c.id === id)?.emoji);
  if (emoji) return <span className={cn("inline-grid place-items-center leading-none", className)} style={{ fontSize: "1.2rem" }}>{emoji}</span>;
  const I = ICONS[id] ?? Hash;
  return <I className={className} />;
}

/** Square channel tile: gradient in the expressive style, neutral outline in minimal (via .chan-tile). */
export function ChannelTile({ id, className, iconClass }: { id: string; className?: string; iconClass?: string }) {
  return (
    <span className={cn("chan-tile grid shrink-0 place-items-center rounded-md border border-border bg-secondary text-text-2", className)} style={{ "--g": gradientCss(id) } as React.CSSProperties}>
      <ChannelIcon id={id} className={iconClass} />
    </span>
  );
}
