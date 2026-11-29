"use client";
import { Avatar as A } from "@base-ui/react/avatar";
import { cn } from "@/lib/utils";

const hue = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

/** Base UI Avatar with a deterministic gradient + initial fallback. */
function Avatar({ name, id, src, className }: { name: string; id: string; src?: string; className?: string }) {
  const h = hue(id);
  return (
    <A.Root className={cn("relative inline-grid size-10 shrink-0 place-items-center overflow-hidden rounded-full align-middle text-[15px] font-semibold text-white", className)}>
      {src && <A.Image src={src} alt={name} className="size-full object-cover" />}
      <A.Fallback
        className="grid size-full place-items-center"
        style={{ background: `linear-gradient(135deg, hsl(${h} 70% 58%), hsl(${(h + 40) % 360} 75% 48%))` }}
      >
        {name.trim()[0]?.toUpperCase()}
      </A.Fallback>
    </A.Root>
  );
}
export { Avatar };
