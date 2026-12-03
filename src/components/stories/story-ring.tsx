"use client";
import { useId } from "react";
import { cn } from "@/lib/utils";

const VB = 64;
const R = 30.5;
const C = 2 * Math.PI * R;

/**
 * Telegram-style segmented ring: one arc per active story, clockwise from 12 o'clock.
 * Unviewed arcs carry Telegram's blue → teal gradient; viewed arcs turn grey and thinner, so you can see at a glance
 * how many stories someone posted and how many you've already watched.
 */
export function StoryRing({ stories, tone = "light", className, children }: {
  stories: { viewed: boolean }[] | null;
  /** "dark" = on the black story viewer: viewed arcs turn translucent white instead of grey */
  tone?: "light" | "dark";
  className?: string;
  children: React.ReactNode;
}) {
  const gid = useId();
  const n = stories?.length ?? 0;
  const step = n ? C / n : C;
  const gap = n > 1 ? Math.min(5, step * 0.35) : 0;
  const seg = step - gap;
  return (
    <span className={cn("relative grid size-[3.75rem] shrink-0 place-items-center", className)}>
      {n > 0 && (
        <svg viewBox={`0 0 ${VB} ${VB}`} aria-hidden className="absolute inset-0 size-full -rotate-90 overflow-visible">
          <defs>
            {/* Telegram's story ring: blue (top-left) → teal (bottom-right). The svg is rotated −90°, so svg (right, top) = screen top-left. */}
            <linearGradient id={gid} x1={VB} y1="0" x2="0" y2={VB} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2aa3ef" /><stop offset="55%" stopColor="#25b3c6" /><stop offset="100%" stopColor="#2fbf9e" />
            </linearGradient>
          </defs>
          {stories!.map((st, i) => {
            const w = st.viewed ? 1.75 : 2.75;
            const cap = n > 1 ? w / 2 : 0; // round caps overhang the dash by half the stroke on each end
            const len = Math.max(0.01, seg - 2 * cap);
            return (
              <circle key={i} cx={VB / 2} cy={VB / 2} r={R} fill="none" strokeLinecap={n > 1 ? "round" : "butt"}
                stroke={st.viewed ? (tone === "dark" ? "rgba(255,255,255,0.4)" : "var(--border-strong)") : `url(#${gid})`} strokeWidth={w}
                strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-(i * step + gap / 2 + cap)}
                className="transition-[stroke,stroke-width] duration-300" />
            );
          })}
        </svg>
      )}
      <span className="grid size-[86%] place-items-center overflow-hidden rounded-full">{children}</span>
    </span>
  );
}
