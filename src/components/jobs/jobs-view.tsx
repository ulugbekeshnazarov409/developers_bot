"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AppBar, BarButton } from "@/components/app-bar";
import { useConfirm } from "@/components/confirm-provider";
import { Briefcase, Clock, ExternalLink, MapPin, Pencil, Plus, Send, Trash2 } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Cell, Section } from "@/components/kit/cell";
import { ChipRow } from "@/components/kit/chip-row";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { EmptyState } from "@/components/kit/empty-state";
import { Markdown } from "@/components/markdown/markdown";
import { Reveal } from "@/components/motion/reveal";
import { ListSkeleton } from "@/components/skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT, type Key } from "@/i18n";
import { api } from "@/lib/api";
import { gradientCss } from "@/lib/channel-theme";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import { openExternal } from "@/lib/share";
import { timeAgo } from "@/lib/time";
import type { Job } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCommunity } from "@/store/community-store";
import { JobEditorSheet, LEVEL_KEY } from "./job-editor-sheet";

type Filter = "all" | "forMe" | "remote" | "freelance" | "internship" | "mine";

function salary(j: Job, lang: string, na: string) {
  if (j.salaryMin == null && j.salaryMax == null) return na;
  const f = new Intl.NumberFormat(lang === "uz" ? "uz-UZ" : lang === "ru" ? "ru-RU" : "en-US", { notation: "compact", maximumFractionDigits: 1 });
  const range = j.salaryMin != null && j.salaryMax != null && j.salaryMin !== j.salaryMax ? `${f.format(j.salaryMin)}–${f.format(j.salaryMax)}` : f.format((j.salaryMin ?? j.salaryMax)!);
  return `${range} ${j.currency}`;
}

function CompanyTile({ job, className }: { job: Job; className?: string }) {
  return (
    <div className={cn("chan-tile grid size-12 shrink-0 place-items-center rounded-2xl border border-border text-[length:calc(1.125rem*var(--fs-scale))] font-bold", className)} style={{ "--g": gradientCss(job.company) } as React.CSSProperties}>
      {job.company.trim()[0]?.toUpperCase() ?? "?"}
    </div>
  );
}

/** Jobs & freelance board: skill-matched listings, open-to-work toggle, post / manage your own listings. */
export function JobsView() {
  const { t, lang } = useT();
  const router = useRouter();
  const confirm = useConfirm();
  const me = useCommunity((s) => s.me);
  const updateMe = useCommunity((s) => s.updateMe);
  const isAdmin = !!me?.isAdmin;
  const [filter, setFilter] = useState<Filter>("all");
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [mine, setMine] = useState<Job[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [editor, setEditor] = useState<"new" | "edit" | null>(null);
  useBackButton(selected && !editor ? () => setSelected(null) : null);

  useEffect(() => { api<Job[]>("/jobs").then(setJobs).catch(() => setJobs([])); }, []);
  useEffect(() => {
    if (filter !== "mine" || mine) return;
    api<Job[]>("/jobs?mine=1").then(setMine).catch(() => setMine([]));
  }, [filter, mine]);

  const rows = useMemo(() => {
    if (filter === "mine") return mine;
    if (!jobs) return null;
    switch (filter) {
      case "forMe": return [...jobs].filter((j) => j.match > 0).sort((a, b) => b.match - a.match);
      case "remote": return jobs.filter((j) => j.workplace === "remote");
      case "freelance": return jobs.filter((j) => j.type === "freelance" || j.type === "contract");
      case "internship": return jobs.filter((j) => j.type === "internship");
      default: return jobs;
    }
  }, [filter, jobs, mine]);

  const current = [...(jobs ?? []), ...(mine ?? [])].find((j) => j.id === selected);
  const canManage = !!current && (current.mine || isAdmin);
  const expired = (j: Job) => j.expired;

  const upsert = (j: Job) => {
    const put = (list: Job[] | null) => (list ? (list.some((x) => x.id === j.id) ? list.map((x) => (x.id === j.id ? j : x)) : [j, ...list]) : list);
    setMine(put);
    setJobs((list) => (j.closed || expired(j) ? list?.filter((x) => x.id !== j.id) ?? null : put(list)));
  };

  const apply = (j: Job) => {
    haptic.impact("light");
    if (j.applyUrl) openExternal(j.applyUrl);
    else if (j.owner.username) openExternal(`https://t.me/${j.owner.username}`);
    else { toast(t("jobs.noContact")); router.push(`/developers/${j.owner.id}`); }
  };

  const setClosed = async (j: Job, closed: boolean) => {
    try { upsert(await api<Job>(`/jobs/${j.id}`, { method: "PATCH", json: { closed } })); haptic.notify(closed ? "warning" : "success"); }
    catch (e) { toast.error(errorText(e)); }
  };
  const remove = async (j: Job) => {
    if (!(await confirm({ title: t("jobs.delete.title"), description: t("jobs.delete.desc"), confirmLabel: t("common.delete") }))) return;
    try {
      await api(`/jobs/${j.id}`, { method: "DELETE" });
      setJobs((l) => l?.filter((x) => x.id !== j.id) ?? null); setMine((l) => l?.filter((x) => x.id !== j.id) ?? null); setSelected(null);
    } catch (e) { toast.error(errorText(e)); }
  };

  const filters: { id: Filter; label: string; count?: number }[] = [
    { id: "all", label: t("jobs.f.all") },
    { id: "forMe", label: t("jobs.f.forMe"), count: jobs?.filter((j) => j.match > 0).length || undefined },
    { id: "remote", label: t("jobs.wp.remote") },
    { id: "freelance", label: t("jobs.type.freelance") },
    { id: "internship", label: t("jobs.type.internship") },
    { id: "mine", label: t("jobs.f.mine") },
  ];

  return (
    <>
      <AppBar title={t("nav.jobs")} actions={<BarButton label={t("jobs.new")} onClick={() => { haptic.selection(); setEditor("new"); }}><Plus className="size-5" /></BarButton>} />
      <ChipRow value={filter} onChange={(v) => setFilter(v as Filter)} items={filters} />
      <div className="mx-auto min-h-0 w-full max-w-[var(--feed-w)] flex-1 overflow-y-auto overscroll-contain pb-4">
        {me && (
          <Section className="mx-3 mb-1 mt-1">
            <Cell icon={<Briefcase className="size-[18px]" />} title={t("jobs.otw")} subtitle={t("jobs.otwHint")}
              trailing={<Switch checked={me.openToWork} aria-label={t("jobs.otw")} onCheckedChange={(v) => { haptic.selection(); updateMe({ openToWork: v }).catch((e) => toast.error(errorText(e))); }} />} />
          </Section>
        )}
        {!rows && <ListSkeleton rows={4} media="square" />}
        {rows?.map((j, i) => (
          <Reveal key={j.id} index={i} className="post-row hairline-b px-4 py-4 transition-colors hover:bg-secondary/50">
            <button type="button" onClick={() => setSelected(j.id)} className="flex w-full items-start gap-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <CompanyTile job={j} />
              <span className="min-w-0 flex-1">
                <span className="t-title line-clamp-2">{j.title}</span>
                <span className="t-meta mt-0.5 block truncate">{j.company}{j.city && ` · ${j.city}`}</span>
                <span className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Badge variant="secondary" className="rounded-pill">{t(`jobs.wp.${j.workplace}` as Key)}</Badge>
                  <Badge variant="outline" className="rounded-pill">{t(`jobs.type.${j.type}` as Key)}</Badge>
                  {(j.closed || expired(j)) && <Badge variant="destructive" className="rounded-pill">{j.closed ? t("jobs.closed") : t("jobs.expired")}</Badge>}
                </span>
                <span className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[length:calc(0.9375rem*var(--fs-scale))] font-semibold tabular-nums">{salary(j, lang, t("jobs.salaryNA"))}</span>
                  <span className="t-meta flex shrink-0 items-center gap-1"><Clock className="size-3" />{timeAgo(j.createdAt)}</span>
                </span>
                {j.match > 0 && <span className="mt-1.5 block text-[length:calc(0.75rem*var(--fs-scale))] font-medium text-primary">{t("jobs.match", { n: j.match })}</span>}
              </span>
            </button>
          </Reveal>
        ))}
        {rows && rows.length === 0 && (
          <EmptyState icon={<Briefcase />} description={filter === "forMe" ? t("jobs.emptyForMe") : t("jobs.empty")}
            action={<Button size="sm" className="rounded-pill" onClick={() => setEditor("new")}><Plus className="size-4" />{t("jobs.new")}</Button>} />
        )}
      </div>

      <Drawer open={!!current && !editor} onOpenChange={(o) => !o && setSelected(null)}>
        <DrawerContent>
          {current && (
            <div className="space-y-4 px-4 pb-4 pt-2">
              <div className="flex items-start gap-3.5">
                <CompanyTile job={current} className="size-14" />
                <div className="min-w-0 flex-1">
                  <DrawerTitle className="t-display">{current.title}</DrawerTitle>
                  <p className="t-meta mt-1">{current.company}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary" className="rounded-pill">{t(`jobs.wp.${current.workplace}` as Key)}</Badge>
                <Badge variant="outline" className="rounded-pill">{t(`jobs.type.${current.type}` as Key)}</Badge>
                {current.level && LEVEL_KEY[current.level] && <Badge variant="outline" className="rounded-pill">{t(LEVEL_KEY[current.level])}</Badge>}
                {current.city && <Badge variant="outline" className="gap-1 rounded-pill"><MapPin className="size-3" />{current.city}</Badge>}
              </div>
              <p className="text-[length:calc(1.125rem*var(--fs-scale))] font-bold tabular-nums">{salary(current, lang, t("jobs.salaryNA"))}</p>
              {current.skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {current.skills.map((s) => {
                    const hit = me?.stack.some((x) => x.toLowerCase().replace(/[^a-z0-9+#]/g, "") === s.toLowerCase().replace(/[^a-z0-9+#]/g, ""));
                    return <Badge key={s} variant={hit ? "default" : "outline"} className="rounded-pill font-mono text-[11px]">{s}</Badge>;
                  })}
                </div>
              )}
              <div className="text-[length:calc(0.9375rem*var(--fs-scale))] leading-[1.6]"><Markdown content={current.description} /></div>
              <button type="button" onClick={() => router.push(`/developers/${current.owner.id}`)} className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Avatar name={current.owner.name} id={current.owner.id} src={current.owner.photoUrl ?? undefined} className="size-9" />
                <span className="min-w-0 flex-1"><span className="t-meta block">{t("jobs.postedBy")}</span><span className="block truncate font-semibold">{current.owner.name}</span></span>
                <span className="t-meta">{timeAgo(current.createdAt)}</span>
              </button>
              {canManage ? (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="secondary" className="h-11 rounded-pill" onClick={() => setEditor("edit")}><Pencil className="size-4" />{t("jobs.edit")}</Button>
                  <Button variant="destructive" className="h-11 rounded-pill" onClick={() => remove(current)}><Trash2 className="size-4" />{t("common.delete")}</Button>
                  <Button variant="outline" className="col-span-2 h-11 rounded-pill" onClick={() => setClosed(current, !(current.closed || expired(current)))}>
                    {current.closed || expired(current) ? t("jobs.reopen") : t("jobs.close")}
                  </Button>
                </div>
              ) : (
                <Button size="lg" className="h-12 w-full gap-2 rounded-pill" onClick={() => apply(current)}>
                  {current.applyUrl ? <ExternalLink className="size-4" /> : <Send className="size-4" />}{t("jobs.apply")}
                </Button>
              )}
            </div>
          )}
        </DrawerContent>
      </Drawer>
      <JobEditorSheet mode={editor} editing={current} onClose={() => setEditor(null)} onSaved={(j) => { upsert(j); if (editor === "new") setSelected(null); }} />
    </>
  );
}
