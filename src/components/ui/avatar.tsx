"use client";
import { Avatar as A } from "@base-ui/react/avatar";
import { cn } from "@/lib/utils";

/** FNV-1a hash → hue so ids that differ by one character still get distinct tones. */
const hue = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return Math.abs(h) % 360; };

/** Restrained identity avatar: a low-saturation tint of the surface, with the initial in a matching tone. */
function Avatar({ name, id, src, className }: { name: string; id: string; src?: string; className?: string }) {
  const h = hue(id);
  return (
    <A.Root className={cn("avatar-slot relative inline-grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border border-border align-middle text-[length:calc(0.8125rem*var(--fs-scale))] font-semibold", className)}>
      {src && <A.Image src={src} alt={name} className="size-full object-cover" />}
      <A.Fallback
        className="avatar-fb grid size-full place-items-center"
        style={{ "--h": h, background: `color-mix(in oklab, hsl(${h} 65% 52%) 20%, var(--surface))`, color: `color-mix(in oklab, hsl(${h} 70% 55%) 85%, var(--foreground))` } as React.CSSProperties}
      >
        {name.trim()[0]?.toUpperCase()}
      </A.Fallback>
    </A.Root>
  );
}
export { Avatar };
