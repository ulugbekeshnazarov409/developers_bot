"use client";
import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, GitFork, Github, Settings, Star } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/i18n";
import { api } from "@/lib/api";
import { openExternal } from "@/lib/share";
import { GithubConnectSheet } from "./github-connect-sheet";
import { langColor } from "./lang-colors";

export type GithubView = {
  login: string; name: string | null; avatarUrl: string; followers: number; publicRepos: number; verified: boolean;
  repos: { name: string; description: string | null; stars: number; forks: number; language: string | null; url: string }[];
  languages: { name: string; share: number }[];
  calendar: { total: number; weeks: number[][] } | null;
};

const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));

/** Contribution heatmap (last ~26 weeks so it stays legible on a phone). */
function Heatmap({ weeks, total }: { weeks: number[][]; total: number }) {
  const { t } = useT();
  const recent = weeks.slice(-26);
  const max = Math.max(1, ...recent.flat());
  const level = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));
  return (
    <div className="mt-4">
      <p className="t-meta mb-2">{t("gh.contribs", { n: total })}</p>
      <div className="flex gap-[3px] overflow-hidden" aria-hidden>
        {recent.map((w, i) => (
          <div key={i} className="flex flex-1 flex-col gap-[3px]">
            {w.map((n, j) => <span key={j} className="aspect-square w-full rounded-[2px]" style={{ background: level(n) ? `color-mix(in oklab, #2fbf9e ${[0, 30, 55, 78, 100][level(n)]}%, var(--fill))` : "var(--fill)" }} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * GitHub on a profile: identity + verification, language mix, most-starred repos and (with a server token) the
 * contribution calendar. On your own profile it doubles as the entry point to link / verify / unlink.
 */
export function GithubCard({ memberId, isMe }: { memberId: string; isMe: boolean }) {
  const { t } = useT();
  const [gh, setGh] = useState<GithubView | null | undefined>(undefined);
  const [manage, setManage] = useState(false);

  const load = useCallback(() => {
    api<{ github: GithubView | null }>(`/members/${isMe ? "me" : memberId}/github`).then((r) => setGh(r.github)).catch(() => setGh(null));
  }, [memberId, isMe]);
  useEffect(load, [load]);

  if (gh === undefined) return <div className="px-3 pt-3"><Skeleton className="h-36 w-full rounded-2xl" /></div>;
  if (!gh && !isMe) return null;

  return (
    <div className="px-3 pt-3">
      {!gh ? (
        <Card className="flex-row items-center gap-3 p-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground text-background"><Github className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-tight">{t("gh.connect")}</p>
            <p className="t-meta mt-0.5">{t("gh.connectHint")}</p>
          </div>
          <Button size="sm" className="rounded-pill px-4" onClick={() => setManage(true)}>{t("gh.link")}</Button>
        </Card>
      ) : (
        <Card className="gap-0 p-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- remote GitHub avatar, already sized by GitHub */}
            <img src={`${gh.avatarUrl}${gh.avatarUrl.includes("?") ? "&" : "?"}s=96`} alt="" className="size-11 shrink-0 rounded-full bg-muted" loading="lazy" />
            <div className="min-w-0 flex-1">
              <button type="button" onClick={() => openExternal(`https://github.com/${gh.login}`)} className="flex max-w-full items-center gap-1.5 text-left font-semibold leading-tight outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                <Github className="size-4 shrink-0" /><span className="truncate">{gh.login}</span>
                {gh.verified && <BadgeCheck aria-label={t("gh.verified")} className="size-4 shrink-0 text-primary" />}
              </button>
              <p className="t-meta mt-0.5">{t("gh.stats", { f: fmt(gh.followers), r: gh.publicRepos })}</p>
            </div>
            {isMe && <Button size="icon-sm" variant="ghost" aria-label={t("gh.manage")} className="rounded-full" onClick={() => setManage(true)}><Settings className="size-4" /></Button>}
          </div>
          {isMe && !gh.verified && <Badge variant="outline" className="mt-3 w-fit rounded-pill">{t("gh.unverified")}</Badge>}

          {gh.languages.length > 0 && (
            <div className="mt-4">
              <div className="flex h-2 overflow-hidden rounded-pill bg-muted">
                {gh.languages.map((l) => <span key={l.name} style={{ width: `${l.share * 100}%`, background: langColor(l.name) }} />)}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                {gh.languages.map((l) => (
                  <span key={l.name} className="flex items-center gap-1.5 text-[length:calc(0.75rem*var(--fs-scale))] text-muted-foreground">
                    <span className="size-2 rounded-full" style={{ background: langColor(l.name) }} />{l.name}<span className="tabular-nums opacity-70">{Math.round(l.share * 100)}%</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {gh.calendar && <Heatmap weeks={gh.calendar.weeks} total={gh.calendar.total} />}

          {gh.repos.length > 0 && (
            <div className="mt-4 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
              {gh.repos.map((r) => (
                <button key={r.name} type="button" onClick={() => openExternal(r.url)}
                  className="flex min-w-0 flex-col rounded-xl border border-border bg-background/60 p-3 text-left outline-none transition-colors hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99]">
                  <span className="truncate font-mono text-[length:calc(0.8125rem*var(--fs-scale))] font-semibold text-primary">{r.name}</span>
                  {r.description && <span className="mt-1 line-clamp-2 text-[length:calc(0.75rem*var(--fs-scale))] text-muted-foreground">{r.description}</span>}
                  <span className="mt-auto flex items-center gap-3 pt-2 text-[length:calc(0.75rem*var(--fs-scale))] text-muted-foreground">
                    {r.language && <span className="flex items-center gap-1"><span className="size-2 rounded-full" style={{ background: langColor(r.language) }} />{r.language}</span>}
                    <span className="flex items-center gap-1 tabular-nums"><Star className="size-3" />{fmt(r.stars)}</span>
                    {r.forks > 0 && <span className="flex items-center gap-1 tabular-nums"><GitFork className="size-3" />{fmt(r.forks)}</span>}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>
      )}
      {isMe && <GithubConnectSheet open={manage} onClose={() => setManage(false)} onChanged={load} linked={gh?.login ?? null} verified={!!gh?.verified} />}
    </div>
  );
}
