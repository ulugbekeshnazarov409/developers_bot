"use client";
import { cn } from "@/lib/utils";

const hue = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

export function Avatar({ name, id, className }: { name: string; id: string; className?: string }) {
  const h = hue(id);
  return (
    <span
      aria-hidden
      className={cn("grid size-10 shrink-0 place-items-center rounded-full text-[15px] font-semibold text-white", className)}
      style={{ background: `linear-gradient(135deg, hsl(${h} 70% 58%), hsl(${(h + 40) % 360} 75% 48%))` }}
    >
      {name.trim()[0]?.toUpperCase()}
    </span>
  );
}
