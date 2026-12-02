"use client";
import { useState } from "react";
import { RotateCcw } from "@/components/icons";
import { AppBar } from "@/components/app-bar";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/kit/combobox";
import { Slider } from "@/components/kit/slider";
import { TabsBar } from "@/components/kit/tabs";
import { Avatar } from "@/components/kit/avatar";
import { Markdown } from "@/components/markdown/markdown";
import { useT, type Key } from "@/i18n";
import { FONTS, fontMeta, type FontMeta } from "@/lib/fonts";
import { loadFont } from "@/lib/font-loader";
import { TYPE_PRESETS, type PresetId, type TypePrefs } from "@/lib/prefs-schema";
import { cn } from "@/lib/utils";
import { usePrefs } from "@/store/prefs-store";
import { Group, Row } from "./field";

type FontSlot = "ui" | "heading" | "body" | "code";
const SLOTS: { id: FontSlot; key: Key; mono?: boolean }[] = [
  { id: "ui", key: "ty.ui" }, { id: "heading", key: "ty.heading" }, { id: "body", key: "ty.body" }, { id: "code", key: "ty.code", mono: true },
];
const PRESETS: PresetId[] = ["studio", "swiss", "linear", "editorial", "classic", "geometric", "mono", "reading", "compact"];

const SAMPLE_CODE = `// useDebounce.ts\nexport function useDebounce<T>(value: T, ms = 250) {\n  const [v, setV] = useState(value);\n  useEffect(() => {\n    const id = setTimeout(() => setV(value), ms);\n    return () => clearTimeout(id);\n  }, [value, ms]);\n  return v;\n}`;

/** Every preview block is rendered with the real design-system classes, so it is the app, not a mock-up. */
function LivePreview() {
  const { t } = useT();
  return (
    <div className="surface overflow-hidden rounded-lg" aria-label={t("ty.preview")}>
      <p className="t-overline hairline-b bg-secondary/40 px-4 py-2">{t("ty.preview")}</p>
      <div className="divide-y divide-border">
        <PV label={t("ty.pv.nav")}>
          <div className="flex gap-4 text-[length:calc(0.84375rem*var(--fs-scale))] font-medium"><span>{t("nav.home")}</span><span className="text-text-2">{t("nav.explore")}</span><span className="text-text-2">{t("nav.channels")}</span><span className="text-text-2">{t("nav.events")}</span></div>
        </PV>
        <PV label={t("ty.pv.heading")}><h3 className="t-display">{t("ty.sample.heading")}</h3></PV>
        <PV label={t("ty.pv.postTitle")}>
          <div className="flex items-center gap-2"><Avatar name="Madina" id="madina" className="size-6" /><span className="text-[length:calc(0.8125rem*var(--fs-scale))] font-medium">Madina</span></div>
          <h4 className="t-title mt-2">{t("ty.sample.title")}</h4>
        </PV>
        <PV label={t("ty.pv.paragraph")}><p className="prose-body">{t("ty.sample.paragraph")}</p></PV>
        <PV label={t("ty.pv.meta")}><p className="t-meta">{t("ty.sample.meta")}</p></PV>
        <PV label={t("ty.pv.button")}><div className="flex gap-2"><Button size="sm" noHaptic>{t("ty.sample.btn1")}</Button><Button size="sm" variant="secondary" noHaptic>{t("ty.sample.btn2")}</Button></div></PV>
        <PV label={t("ty.pv.code")}><Markdown content={"```ts\n" + SAMPLE_CODE + "\n```"} /></PV>
        <PV label={t("ty.pv.comment")}><Markdown content={t("ty.sample.comment")} className="text-[length:calc(0.875rem*var(--fs-scale))]" /></PV>
      </div>
    </div>
  );
}
const PV = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="px-4 py-3.5"><p className="t-overline mb-2 opacity-70">{label}</p>{children}</div>
);

function FontPicker({ slot, label, mono }: { slot: FontSlot; label: string; mono?: boolean }) {
  const { t } = useT();
  const value = usePrefs((s) => s.type[slot]);
  const setType = usePrefs((s) => s.setType);
  const [loading, setLoading] = useState(false);
  const items = FONTS.filter((f: FontMeta) => (mono ? f.category === "mono" : f.category !== "mono")).map((f) => ({ value: f.id, label: f.label, hint: f.cyrillic ? "" : "Latin" }));
  const meta = fontMeta(value);

  const choose = (id: string) => {
    setLoading(true);
    loadFont(id).finally(() => setLoading(false)); // begin fetching immediately; the applier swaps the variable when ready
    setType({ [slot]: id } as Partial<TypePrefs>);
  };

  return (
    <Row label={label} stack hint={loading ? t("ty.loading") : meta && !meta.cyrillic ? t("ty.noCyrillic") : undefined}>
      <Combobox aria-label={label} items={items} value={value} onValueChange={choose} />
    </Row>
  );
}

export function TypographyStudio() {
  const { t } = useT();
  const type = usePrefs((s) => s.type);
  const { setType, applyPreset, resetType } = usePrefs.getState();
  const [preset, setPreset] = useState<PresetId | null>(null);
  const num = (v: number, d = 2) => v.toFixed(d);

  const set = (patch: Partial<TypePrefs>) => { setPreset(null); setType(patch); };

  return (
    <>
      <AppBar title={t("ty.title")} back parent={{ label: t("nav.settings"), href: "/settings" }} actions={<Button size="sm" variant="ghost" onClick={() => { setPreset(null); resetType(); }}><RotateCcw className="size-4" /> {t("common.reset")}</Button>} />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 p-4 pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:p-6">
          <div className="space-y-6">
            <Group title={t("ty.presets")}>
              <div className="grid grid-cols-2 gap-px bg-border">
                {PRESETS.map((id) => {
                  const p = TYPE_PRESETS[id];
                  return (
                    <button key={id} onClick={() => { setPreset(id); applyPreset(id); }} aria-pressed={preset === id} className={cn("bg-surface px-3.5 py-3 text-left outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", preset === id && "bg-secondary")}>
                      <span className="block text-[length:calc(0.84375rem*var(--fs-scale))] font-medium">{t(`ty.preset.${id}` as Key)}</span>
                      <span className="t-meta block truncate">{fontMeta(p.heading!)?.label} / {fontMeta(p.body!)?.label}</span>
                    </button>
                  );
                })}
              </div>
            </Group>

            <Group title={t("ty.fonts")}>
              {SLOTS.map((s) => <FontPicker key={s.id} slot={s.id} label={t(s.key)} mono={s.mono} />)}
            </Group>

            <Group title={t("ty.metrics")}>
              <Row label="" stack><Slider label={t("ty.weight")} value={type.weight} min={300} max={700} step={50} onValueChange={(v) => set({ weight: v })} /></Row>
              <Row label="" stack><Slider label={t("ty.size")} value={type.baseSize} min={13} max={20} step={0.5} onValueChange={(v) => set({ baseSize: v })} format={(v) => `${v}px`} /></Row>
              <Row label="" stack><Slider label={t("ty.scale")} value={type.headingScale} min={0.85} max={1.4} step={0.05} onValueChange={(v) => set({ headingScale: v })} format={(v) => `×${num(v)}`} /></Row>
              <Row label="" stack><Slider label={t("ty.lineHeight")} value={type.lineHeight} min={1.25} max={2} step={0.05} onValueChange={(v) => set({ lineHeight: v })} format={(v) => num(v)} /></Row>
              <Row label="" stack><Slider label={t("ty.tracking")} value={type.letterSpacing} min={-0.04} max={0.08} step={0.005} onValueChange={(v) => set({ letterSpacing: v })} format={(v) => `${num(v, 3)}em`} /></Row>
              <Row label="" stack><Slider label={t("ty.paraGap")} value={type.paragraphGap} min={0.3} max={1.8} step={0.05} onValueChange={(v) => set({ paragraphGap: v })} format={(v) => `${num(v)}em`} /></Row>
              <Row label="" stack><Slider label={t("ty.codeSize")} value={type.codeSize} min={11} max={18} step={0.5} onValueChange={(v) => set({ codeSize: v })} format={(v) => `${v}px`} /></Row>
              <Row label="" stack><Slider label={t("ty.readWidth")} value={type.readWidth} min={480} max={960} step={20} onValueChange={(v) => set({ readWidth: v })} format={(v) => `${v}px`} /></Row>
              <Row label={t("ty.rendering")} stack>
                <TabsBar layoutId="ty-render" value={type.rendering} onChange={(v) => set({ rendering: v as TypePrefs["rendering"] })} items={[{ id: "auto", label: t("ty.rendering.auto") }, { id: "antialiased", label: t("ty.rendering.antialiased") }, { id: "legibility", label: t("ty.rendering.legibility") }]} />
              </Row>
            </Group>
            <p className="t-meta px-1 lg:hidden">{t("set.synced")}</p>
          </div>

          <div className="lg:sticky lg:top-4 lg:self-start">
            <LivePreview />
            <p className="t-meta mt-3 hidden px-1 lg:block">{t("set.synced")}</p>
          </div>
        </div>
      </div>
    </>
  );
}
