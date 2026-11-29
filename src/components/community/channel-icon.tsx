"use client";
import { BookOpen, Brain, Briefcase, Hash, HelpCircle, MessageCircle, Rocket, Smartphone, type LucideIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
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
