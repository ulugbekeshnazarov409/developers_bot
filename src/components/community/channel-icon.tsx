import { BookOpen, Brain, Briefcase, Hash, HelpCircle, MessageCircle, Rocket, Smartphone, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  general: MessageCircle, qa: HelpCircle, showcase: Rocket, mobile: Smartphone, ai: Brain, jobs: Briefcase, resources: BookOpen,
};
export function ChannelIcon({ id, className }: { id: string; className?: string }) {
  const I = ICONS[id] ?? Hash;
  return <I className={className} />;
}
