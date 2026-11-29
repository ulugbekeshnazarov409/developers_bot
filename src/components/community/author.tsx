"use client";
import { cn } from "@/lib/utils";
import { MEMBERS, ME } from "@/lib/community-data";
import { ROLES } from "@/lib/onboarding-data";
import { useApp } from "@/store/app-store";

export type Author = { id: string; name: string; role: string };

export function useAuthor(id: string): Author {
  const profile = useApp((s) => s.profile);
  if (id === ME) return { id, name: profile.name || "Siz", role: ROLES.find((r) => r.id === profile.role)?.label ?? "Developer" };
  const m = MEMBERS.find((x) => x.id === id);
  return { id, name: m?.name ?? "Noma'lum", role: m?.role ?? "" };
}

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
