"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { ChipRow } from "@/components/kit/chip-row";
import { Select } from "@/components/kit/select";
import { MainAction } from "@/components/main-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT, type Key } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import type { Job, JobType, Workplace } from "@/lib/types";

export const JOB_TYPES: JobType[] = ["fulltime", "parttime", "contract", "freelance", "internship"];
export const WORKPLACES: Workplace[] = ["remote", "hybrid", "onsite"];
const LEVELS = ["", "junior", "middle", "senior", "lead"];
const CURRENCIES = ["USD", "UZS", "EUR", "RUB"];
export const LEVEL_KEY: Record<string, Key> = { junior: "level.junior.l", middle: "level.middle.l", senior: "level.senior.l", lead: "level.lead.l" };

const num = (s: string) => { const n = Number(s.replace(/[^\d]/g, "")); return s.trim() && Number.isFinite(n) ? n : null; };

function Form({ editing, onDone }: { editing?: Job; onDone: (j?: Job) => void }) {
  const { t } = useT();
  const [f, setF] = useState({
    title: editing?.title ?? "", company: editing?.company ?? "", type: editing?.type ?? "fulltime" as JobType, workplace: editing?.workplace ?? "remote" as Workplace,
    city: editing?.city ?? "", level: editing?.level ?? "", salaryMin: editing?.salaryMin?.toString() ?? "", salaryMax: editing?.salaryMax?.toString() ?? "",
    currency: editing?.currency ?? "USD", skills: editing?.skills.join(", ") ?? "", description: editing?.description ?? "", applyUrl: editing?.applyUrl ?? "",
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const [busy, setBusy] = useState(false);
  const url = f.applyUrl.trim();
  const valid = f.title.trim().length >= 3 && f.company.trim().length >= 2 && f.description.trim().length >= 20 && (!url || /^https:\/\//.test(url));

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    const json = {
      title: f.title.trim(), company: f.company.trim(), type: f.type, workplace: f.workplace, city: f.city.trim(), level: f.level,
      salaryMin: num(f.salaryMin), salaryMax: num(f.salaryMax), currency: f.currency,
      skills: [...new Set(f.skills.split(/[,\n]/).map((s) => s.trim()).filter(Boolean))].slice(0, 12), description: f.description.trim(), applyUrl: url,
    };
    try {
      const j = await api<Job>(editing ? `/jobs/${editing.id}` : "/jobs", { method: editing ? "PATCH" : "POST", json });
      haptic.notify("success");
      toast.success(editing ? t("common.saved") : t("jobs.created"));
      onDone(j);
    } catch (e) {
      haptic.notify("error");
      toast.error(e instanceof ApiError && e.message === "job limit reached" ? t("jobs.limit") : errorText(e));
    } finally { setBusy(false); }
  };

  return (
    <>
      <div className="space-y-4 px-4 pb-3 pt-2">
        <DrawerTitle className="t-display">{editing ? t("jobs.edit") : t("jobs.new")}</DrawerTitle>
        <div className="space-y-1.5">
          <Label htmlFor="job-title">{t("jobs.title")}</Label>
          <Input id="job-title" value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={100} placeholder={t("jobs.titlePh")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="job-company">{t("jobs.company")}</Label>
          <Input id="job-company" value={f.company} onChange={(e) => set("company", e.target.value)} maxLength={80} placeholder={t("jobs.companyPh")} />
        </div>
        <div className="space-y-1.5">
          <Label>{t("jobs.typeL")}</Label>
          <ChipRow className="-mx-4 py-1" label={t("jobs.typeL")} value={f.type} onChange={(v) => set("type", v as JobType)} items={JOB_TYPES.map((k) => ({ id: k, label: t(`jobs.type.${k}` as Key) }))} />
        </div>
        <div className="space-y-1.5">
          <Label>{t("jobs.workplace")}</Label>
          <ChipRow className="-mx-4 py-1" label={t("jobs.workplace")} value={f.workplace} onChange={(v) => set("workplace", v as Workplace)} items={WORKPLACES.map((k) => ({ id: k, label: t(`jobs.wp.${k}` as Key) }))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="job-city">{t("jobs.city")}</Label>
            <Input id="job-city" value={f.city} onChange={(e) => set("city", e.target.value)} maxLength={60} placeholder="Tashkent" />
          </div>
          <div className="space-y-1.5">
            <Label>{t("jobs.level")}</Label>
            <Select aria-label={t("jobs.level")} className="w-full" value={f.level} onValueChange={(v) => set("level", v)} items={LEVELS.map((l) => ({ value: l, label: l ? t(LEVEL_KEY[l]) : t("jobs.anyLevel") }))} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>{t("jobs.salary")}</Label>
          <div className="grid grid-cols-[1fr_1fr_6rem] gap-2">
            <Input inputMode="numeric" aria-label={t("jobs.from")} placeholder={t("jobs.from")} value={f.salaryMin} onChange={(e) => set("salaryMin", e.target.value)} />
            <Input inputMode="numeric" aria-label={t("jobs.to")} placeholder={t("jobs.to")} value={f.salaryMax} onChange={(e) => set("salaryMax", e.target.value)} />
            <Select aria-label="Currency" className="w-full" value={f.currency} onValueChange={(v) => set("currency", v)} items={CURRENCIES.map((c) => ({ value: c, label: c }))} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="job-skills">{t("jobs.skills")}</Label>
          <Input id="job-skills" value={f.skills} onChange={(e) => set("skills", e.target.value)} placeholder={t("jobs.skillsPh")} autoCapitalize="none" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="job-desc">{t("jobs.desc")}</Label>
          <Textarea id="job-desc" value={f.description} onChange={(e) => set("description", e.target.value)} rows={6} maxLength={4000} placeholder={t("jobs.descPh")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="job-url">{t("jobs.applyUrl")}</Label>
          <Input id="job-url" type="url" inputMode="url" value={f.applyUrl} onChange={(e) => set("applyUrl", e.target.value)} placeholder="https://" autoCapitalize="none" />
          <p className="t-meta">{t("jobs.applyUrlHint")}</p>
        </div>
      </div>
      <MainAction text={editing ? t("post.save") : t("jobs.publish")} disabled={!valid} loading={busy} onClick={submit} />
    </>
  );
}

/** Create (`mode === "new"`) or edit a job listing. */
export function JobEditorSheet({ mode, editing, onClose, onSaved }: { mode: "new" | "edit" | null; editing?: Job; onClose: () => void; onSaved: (j: Job) => void }) {
  useBackButton(mode ? onClose : null);
  return (
    <Drawer open={!!mode} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>{mode && <Form key={editing?.id ?? "new"} editing={mode === "edit" ? editing : undefined} onDone={(j) => { if (j) onSaved(j); onClose(); }} />}</DrawerContent>
    </Drawer>
  );
}
