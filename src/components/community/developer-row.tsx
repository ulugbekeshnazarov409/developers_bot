"use client";
import Link from "next/link";
import { Avatar } from "@/components/kit/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useT, type Key } from "@/i18n";
import { haptic } from "@/lib/haptics";
import type { Member } from "@/lib/types";
import { useCommunity } from "@/store/community-store";

const LEVEL_KEY: Record<string, Key> = { junior: "level.junior.l", middle: "level.middle.l", senior: "level.senior.l" };

/** One developer in a list: identity, stack, reputation, follow. */
export function DeveloperRow({ m }: { m: Member }) {
  const { t } = useT();
  const toggleFollow = useCommunity((s) => s.toggleFollow);
  return (
    <div className="hairline-b flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-secondary/50">
      <Link href={`/developers/${m.id}`} className="avatar-slot shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={m.name}>
        <Avatar name={m.name} id={m.id} src={m.photoUrl ?? undefined} className="size-10" />
      </Link>
      <Link href={`/developers/${m.id}`} className="min-w-0 flex-1 outline-none">
        <span className="flex items-center gap-2">
          <span className="truncate font-medium leading-tight">{m.name}</span>
          {LEVEL_KEY[m.level] && <Badge variant="outline">{t(LEVEL_KEY[m.level])}</Badge>}
        </span>
        <span className="t-meta mt-0.5 block truncate">{m.role || "Developer"}{m.city ? ` · ${m.city}` : ""}{m.distanceKm != null ? ` · ${t("dev.kmAway", { n: m.distanceKm })}` : ""} · {t("dev.reputation").toLowerCase()} {m.reputation}</span>
        {m.stack.length > 0 && <span className="mt-1.5 flex flex-wrap gap-1">{m.stack.slice(0, 4).map((s) => <span key={s} className="rounded-sm border border-border px-1.5 py-0.5 font-mono text-[length:calc(0.6875rem*var(--fs-scale))] text-text-2">{s}</span>)}</span>}
      </Link>
      <Button size="sm" variant={m.following ? "secondary" : "default"} onClick={() => { haptic.selection(); toggleFollow(m.id); }}>{m.following ? t("mem.following") : t("mem.follow")}</Button>
    </div>
  );
}
