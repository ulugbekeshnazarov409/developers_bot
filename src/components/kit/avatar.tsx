"use client";
import { Avatar as UiAvatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

/** FNV-1a hash → hue so ids that differ by one character still get distinct tones. */
const hue = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return Math.abs(h) % 360; };

/** Identity avatar = shadcn Avatar; the fallback initial gets a stable, low-saturation tint derived from the id. */
function Avatar({ name, id, src, className }: { name: string; id: string; src?: string; className?: string }) {
  const h = hue(id);
  return (
    <UiAvatar className={cn("avatar-slot size-9 text-[length:calc(0.8125rem*var(--fs-scale))] font-semibold", className)}>
      {src && <AvatarImage src={src} alt={name} />}
      <AvatarFallback style={{ background: `color-mix(in oklab, hsl(${h} 65% 52%) 18%, var(--surface))`, color: `color-mix(in oklab, hsl(${h} 70% 50%) 85%, var(--foreground))` }}>
        {name.trim()[0]?.toUpperCase()}
      </AvatarFallback>
    </UiAvatar>
  );
}
export { Avatar };
