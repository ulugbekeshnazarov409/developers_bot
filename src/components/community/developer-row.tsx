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

/** Discovery card (grid): identity, role, stack, the numbers that matter and a quiet follow toggle. */
export function DeveloperCard({ m }: { m: Member }) {
  const { t } = useT();
  const toggleFollow = useCommunity((s) => s.toggleFollow);
  const me = useCommunity((s) => s.me?.id);
  return (
    <article className="group relative flex flex-col rounded-lg border border-border bg-surface p-4 shadow-[var(--shadow-1)] transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-[var(--shadow-2)]">
      <div className="flex items-start gap-3">
        <Avatar name={m.name} id={m.id} src={m.photoUrl ?? undefined} className="size-11" />
        <div className="min-w-0 flex-1">
          {/* stretched link: the whole card opens the profile; the follow button sits above it */}
          <Link href={`/developers/${m.id}`} className="block truncate font-medium leading-tight outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring">{m.name}</Link>
          <p className="t-meta mt-0.5 truncate">{m.role || "Developer"}{m.city ? ` · ${m.city}` : ""}</p>
        </div>
        {LEVEL_KEY[m.level] && <Badge variant="outline" className="shrink-0">{t(LEVEL_KEY[m.level])}</Badge>}
      </div>
      {m.bio && <p className="mt-3 line-clamp-2 text-[length:calc(0.8125rem*var(--fs-scale))] text-text-2">{m.bio}</p>}
      {m.stack.length > 0 && <div className="mt-3 flex flex-wrap gap-1">{m.stack.slice(0, 5).map((s) => <span key={s} className="rounded-sm border border-border bg-fill/60 px-1.5 py-0.5 font-mono text-[length:calc(0.6875rem*var(--fs-scale))] text-text-2">{s}</span>)}</div>}
      <div className="mt-auto flex items-center gap-4 pt-4">
        <dl className="flex min-w-0 flex-1 gap-4 text-[length:calc(0.75rem*var(--fs-scale))] text-subtle">
          <div><dt className="sr-only">{t("dev.reputation")}</dt><dd><span className="font-mono font-semibold tabular-nums text-foreground">{m.reputation}</span> {t("dev.reputation").toLowerCase()}</dd></div>
          <div><dt className="sr-only">{t("dev.followers")}</dt><dd><span className="font-mono font-semibold tabular-nums text-foreground">{m.followers}</span> {t("dev.followers").toLowerCase()}</dd></div>
          {m.distanceKm != null && <div><dd>{t("dev.kmAway", { n: m.distanceKm })}</dd></div>}
        </dl>
        {m.id !== me && (
          <Button size="sm" variant={m.following ? "ghost" : "outline"} className="relative z-10" aria-pressed={m.following} onClick={() => { haptic.selection(); toggleFollow(m.id); }}>
            {m.following ? t("mem.following") : t("mem.follow")}
          </Button>
        )}
      </div>
    </article>
  );
}

/** One developer in a list: identity, stack, reputation, follow. */
export function DeveloperRow({ m }: { m: Member }) {
  const { t } = useT();
  const toggleFollow = useCommunity((s) => s.toggleFollow);
  return (
    <div className="hairline-b flex items-start gap-3 px-4 py-4 transition-colors hover:bg-secondary/50">
      <Link href={`/developers/${m.id}`} className="avatar-slot shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={m.name}>
        <Avatar name={m.name} id={m.id} src={m.photoUrl ?? undefined} className="size-12" />
      </Link>
      <Link href={`/developers/${m.id}`} className="min-w-0 flex-1 outline-none">
        <span className="flex items-center gap-2">
          <span className="truncate text-[length:calc(1rem*var(--fs-scale))] font-semibold leading-tight">{m.name}</span>
          {LEVEL_KEY[m.level] && <Badge variant="outline" className="shrink-0">{t(LEVEL_KEY[m.level])}</Badge>}
        </span>
        <span className="t-meta mt-0.5 block truncate">{m.role || "Developer"}{m.city ? ` · ${m.city}` : ""}{m.distanceKm != null ? ` · ${t("dev.kmAway", { n: m.distanceKm })}` : ""} · {t("dev.reputation").toLowerCase()} {m.reputation}</span>
        {m.stack.length > 0 && <span className="mt-1.5 flex flex-wrap gap-1">{m.stack.slice(0, 4).map((s) => <span key={s} className="rounded-sm border border-border px-1.5 py-0.5 font-mono text-[length:calc(0.6875rem*var(--fs-scale))] text-text-2">{s}</span>)}</span>}
      </Link>
      <Button size="sm" className="h-8 rounded-pill px-4" variant={m.following ? "secondary" : "default"} aria-pressed={m.following} onClick={() => { haptic.selection(); toggleFollow(m.id); }}>{m.following ? t("mem.following") : t("mem.follow")}</Button>
    </div>
  );
}
