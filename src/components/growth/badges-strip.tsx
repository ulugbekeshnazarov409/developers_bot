"use client";
import { useEffect, useState } from "react";
import { BadgeCheck, Crown, Github, Heart, LifeBuoy, MessageCircle, Pencil, Rocket, StarFill, Users } from "@/components/icons";
import type { IconType } from "@/components/icons";
import { toast } from "sonner";
import { useT, type Key } from "@/i18n";
import { api } from "@/lib/api";
import type { BadgeId } from "@/lib/types";

const META: Record<BadgeId, { icon: IconType; tone: string }> = {
  top10: { icon: Crown, tone: "#f5b301" },
  helper: { icon: LifeBuoy, tone: "#10b981" },
  popular: { icon: Heart, tone: "#f43f5e" },
  influencer: { icon: Users, tone: "#8b5cf6" },
  author: { icon: Pencil, tone: "#3b82f6" },
  talker: { icon: MessageCircle, tone: "#06b6d4" },
  github: { icon: Github, tone: "#64748b" },
  supporter: { icon: StarFill, tone: "#f59e0b" },
  firstAnswer: { icon: BadgeCheck, tone: "#22c55e" },
  firstPost: { icon: Rocket, tone: "#6366f1" },
};

/** Earned achievement badges on a profile. Renders nothing until there's at least one. */
export function BadgesStrip({ memberId, isMe }: { memberId: string; isMe: boolean }) {
  const { t } = useT();
  const [badges, setBadges] = useState<BadgeId[]>([]);
  useEffect(() => {
    let live = true;
    api<{ badges: BadgeId[] }>(`/members/${isMe ? "me" : memberId}/badges`).then((r) => live && setBadges(r.badges)).catch(() => null);
    return () => { live = false; };
  }, [memberId, isMe]);
  if (!badges.length) return null;
  return (
    <section className="px-3 pt-3" aria-label={t("badge.title")}>
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
        {badges.map((b) => {
          const m = META[b];
          return (
            <button key={b} type="button" title={t(`badge.${b}.d` as Key)} onClick={() => toast(t(`badge.${b}` as Key), { description: t(`badge.${b}.d` as Key) })} className="flex shrink-0 items-center gap-1.5 rounded-pill border px-2.5 py-1 text-[length:calc(0.75rem*var(--fs-scale))] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
                style={{ color: m.tone, borderColor: `color-mix(in oklab, ${m.tone} 35%, transparent)`, background: `color-mix(in oklab, ${m.tone} 10%, transparent)` }}>
                <m.icon className="size-3.5" />{t(`badge.${b}` as Key)}
            </button>
          );
        })}
      </div>
    </section>
  );
}
