"use client";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { AtSign, Check, MapPin, Plus, Search, X } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { TabsBar } from "@/components/kit/tabs";
import { MainAction } from "@/components/main-action";
import { useConfirm } from "@/components/confirm-provider";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { tNow, useT, type Key } from "@/i18n";
import { ApiError } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import { LEVELS, ROLES, STACK } from "@/lib/onboarding-data";
import type { Me } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCommunity } from "@/store/community-store";

/** Labelled field with optional counter / hint — keeps every control aligned and accessible. */
function Field({ label, htmlFor, counter, hint, children }: { label: string; htmlFor?: string; counter?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between"><label htmlFor={htmlFor} className="text-[length:calc(0.8125rem*var(--fs-scale))] font-medium">{label}</label>{counter && <span className="t-meta tabular-nums">{counter}</span>}</div>
      {children}
      {hint && <p className="t-meta">{hint}</p>}
    </div>
  );
}
const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-3"><h3 className="t-overline hairline-b pb-2">{title}</h3>{children}</section>
);
const inputCls = "h-10 w-full rounded-md border border-border bg-surface px-3 text-[length:calc(0.9375rem*var(--fs-scale))] outline-none transition-colors placeholder:text-subtle hover:border-border-strong focus-visible:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring";

function Form({ me, onClose, onDirty }: { me: Me; onClose: () => void; onDirty: (d: boolean) => void }) {
  const { t } = useT();
  const updateMe = useCommunity((s) => s.updateMe);
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio);
  const [city, setCity] = useState(me.city);
  const [role, setRole] = useState(me.role);
  const [level, setLevel] = useState(me.level);
  const [stack, setStack] = useState(me.stack);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);

  const dirty = name !== me.name || bio !== me.bio || city !== me.city || role !== me.role || level !== me.level || stack.join() !== me.stack.join();
  const valid = name.trim().length >= 2;
  // report dirtiness to the sheet (used by the discard guard)
  useEffect(() => { onDirty(dirty); }, [dirty, onDirty]);

  const options = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const all = [...new Set([...stack, ...STACK])];
    return needle ? all.filter((s) => s.toLowerCase().includes(needle)) : all;
  }, [q, stack]);
  const custom = q.trim();
  const canAddCustom = custom.length > 0 && custom.length <= 30 && !all(stack, custom, STACK);

  const toggle = (s: string) => { haptic.selection(); setStack((x) => (x.includes(s) ? x.filter((y) => y !== s) : x.length < 30 ? [...x, s] : x)); };
  const addCustom = () => { if (!canAddCustom) return; setStack((x) => [...x, custom]); setQ(""); haptic.selection(); };

  const save = async () => {
    setBusy(true);
    try { await updateMe({ name: name.trim(), bio: bio.trim(), city: city.trim(), role, level, stack }); haptic.notify("success"); toast.success(t("ep.saved")); onDirty(false); onClose(); }
    catch (e) { haptic.notify("error"); toast.error(e instanceof ApiError ? e.message : tNow("err.network")); }
    finally { setBusy(false); }
  };

  const roleLabel = ROLES.find((r) => r.id === role) ? t(`role.${role}.l` as Key) : "";

  return (
    <>
      <div className="space-y-6 px-4 pb-3 pt-1">
        <DrawerTitle className="t-display">{t("prof.edit")}</DrawerTitle>

        {/* live identity preview */}
        <div className="surface flex items-center gap-3 rounded-lg p-3">
          <Avatar name={name || "?"} id={me.id} src={me.photoUrl ?? undefined} className="size-12 text-lg" />
          <div className="min-w-0">
            <p className="truncate font-semibold leading-tight">{name.trim() || "—"}</p>
            <p className="t-meta truncate">{[roleLabel, city.trim()].filter(Boolean).join(" · ") || "—"}</p>
            <p className="t-meta">{t("ep.photoHint")}</p>
          </div>
        </div>

        <Section title={t("ep.basic")}>
          <Field label={t("prof.name")} htmlFor="ep-name" counter={`${name.length}/60`}>
            <input id="ep-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" />
          </Field>
          {me.username && (
            <Field label={t("ep.username")} hint={t("ep.usernameHint")}>
              <div className={cn(inputCls, "flex items-center gap-2 bg-secondary text-text-2")}><AtSign className="size-4" />{me.username}</div>
            </Field>
          )}
          <Field label={t("prof.city")} htmlFor="ep-city">
            <div className="relative"><MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" /><input id="ep-city" className={cn(inputCls, "pl-9")} value={city} onChange={(e) => setCity(e.target.value)} maxLength={60} placeholder={t("ep.cityPh")} /></div>
          </Field>
        </Section>

        <Section title={t("ep.roleSection")}>
          <div role="radiogroup" aria-label={t("ep.roleSection")} className="grid grid-cols-2 gap-2">
            {ROLES.map((r) => {
              const on = role === r.id;
              const Icon = r.icon;
              return (
                <button key={r.id} type="button" role="radio" aria-checked={on} onClick={() => { haptic.selection(); setRole(r.id); }}
                  className={cn("flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-foreground bg-secondary" : "border-border hover:bg-secondary")}>
                  {Icon && <Icon className={cn("size-[18px] shrink-0", on ? "text-foreground" : "text-text-2")} />}
                  <span className="min-w-0 flex-1 text-[length:calc(0.84375rem*var(--fs-scale))] font-medium leading-tight">{t(`role.${r.id}.l` as Key)}</span>
                  {on && <Check className="size-4 shrink-0" />}
                </button>
              );
            })}
          </div>
          <Field label={t("ep.levelSection")}>
            <TabsBar layoutId="ep-level" value={level} onChange={setLevel} items={LEVELS.map((l) => ({ id: l.id, label: t(`level.${l.id}.l` as Key) }))} />
          </Field>
        </Section>

        <Section title={t("ep.aboutSection")}>
          <Field label={t("prof.about")} htmlFor="ep-bio" counter={`${bio.length}/300`} hint={t("ep.bioHint")}>
            <textarea id="ep-bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={300} placeholder={t("prof.bio")} className={cn(inputCls, "h-auto resize-none py-2.5 leading-snug")} />
          </Field>
        </Section>

        <Section title={t("ep.stackSection")}>
          <div className="flex items-center justify-between"><p className="t-meta">{t("ep.selected", { n: stack.length })}</p>{stack.length > 0 && <button type="button" onClick={() => setStack([])} className="t-meta hover:text-foreground">{t("common.reset")}</button>}</div>
          {stack.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {stack.map((s) => (
                <motion.button layout key={s} type="button" onClick={() => toggle(s)} aria-label={`${s} ✕`} className="inline-flex items-center gap-1 rounded-sm border border-foreground bg-secondary px-2 py-1 font-mono text-[length:calc(0.75rem*var(--fs-scale))] outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {s}<X className="size-3" />
                </motion.button>
              ))}
            </div>
          )}
          <label className="flex h-10 items-center gap-2 rounded-md border border-border bg-surface px-3 text-subtle focus-within:border-foreground/50 focus-within:ring-2 focus-within:ring-ring">
            <Search className="size-4" />
            <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustom(); } }} placeholder={t("ep.stackSearch")} aria-label={t("ep.stackSearch")} maxLength={30} className="h-full min-w-0 flex-1 bg-transparent text-[length:calc(0.875rem*var(--fs-scale))] text-foreground outline-none placeholder:text-subtle" />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {options.filter((s) => !stack.includes(s)).slice(0, 24).map((s) => (
              <button key={s} type="button" onClick={() => toggle(s)} className="rounded-sm border border-border px-2 py-1 font-mono text-[length:calc(0.75rem*var(--fs-scale))] text-text-2 outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{s}</button>
            ))}
            {canAddCustom && <button type="button" onClick={addCustom} className="inline-flex items-center gap-1 rounded-sm border border-dashed border-border-strong px-2 py-1 text-[length:calc(0.75rem*var(--fs-scale))] text-foreground hover:bg-secondary"><Plus className="size-3" />{t("ep.addCustom", { name: custom })}</button>}
          </div>
        </Section>
      </div>
      <MainAction text={t("post.save")} disabled={!valid || !dirty} loading={busy} onClick={save} />
    </>
  );
}

const all = (stack: string[], v: string, base: string[]) => [...stack, ...base].some((s) => s.toLowerCase() === v.toLowerCase());

/** Profile editor: live preview, grouped fields, role cards, searchable stack, unsaved-changes guard. */
export function EditProfileSheet({ me, open, onClose }: { me: Me; open: boolean; onClose: () => void }) {
  const { t } = useT();
  const confirm = useConfirm();
  const [dirty, setDirty] = useState(false);
  const attempt = async () => {
    if (dirty && !(await confirm({ title: t("ep.discardTitle"), description: t("ep.discardDesc"), confirmLabel: t("ep.discard") }))) return;
    setDirty(false); onClose();
  };
  useBackButton(open ? attempt : null);
  return (
    <Drawer open={open} onOpenChange={(o) => !o && attempt()}>
      <DrawerContent>{open && <Form me={me} onClose={() => { setDirty(false); onClose(); }} onDirty={setDirty} />}</DrawerContent>
    </Drawer>
  );
}
