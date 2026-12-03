"use client";
import { useState } from "react";
import { ChevronDown, ChevronRight, Type } from "@/components/icons";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { Slider } from "@/components/kit/slider";
import { TabsBar } from "@/components/kit/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Switch } from "@/components/ui/switch";
import { useTelegram } from "@/components/telegram-provider";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT, type Key } from "@/i18n";
import { transitionTheme } from "@/lib/theme";
import type { Prefs } from "@/lib/prefs-schema";
import { cn } from "@/lib/utils";
import { usePrefs } from "@/store/prefs-store";
import { Group, Row } from "./field";
import { TypographyPanel } from "./typography-panel";

const ACCENTS = [
  { id: "iris", css: "#5b5bd6" }, { id: "emerald", css: "#10b981" }, { id: "telegram", css: "linear-gradient(135deg,#3390ec,#8774e1)" }, { id: "blue", css: "#3b82f6" },
  { id: "violet", css: "#8b5cf6" }, { id: "amber", css: "#f59e0b" }, { id: "rose", css: "#f43f5e" }, { id: "neutral", css: "var(--foreground)" },
] as const;

/** Segmented control bound to one preference key. */
function Seg<K extends keyof Prefs>({ prop, options }: { prop: K; options: { id: Prefs[K] & string; key: Key }[] }) {
  const { t } = useT();
  const value = usePrefs((s) => s[prop]) as string;
  return <TabsBar value={value} onChange={(v) => usePrefs.getState().set({ [prop]: v } as Partial<Prefs>)} items={options.map((o) => ({ id: o.id, label: t(o.key) }))} />;
}

const PRESET_PX = { sharp: 3, subtle: 8, rounded: 14 } as const;

/** Corner radius: three presets plus a 0–28 px slider, with a live preview of a card, a button and a chip. */
export function RadiusControl() {
  const { t } = useT();
  const radius = usePrefs((s) => s.radius);
  const radiusPx = usePrefs((s) => s.radiusPx);
  const px = radiusPx ?? PRESET_PX[radius];
  const preset = radiusPx == null ? radius : (Object.entries(PRESET_PX).find(([, v]) => v === radiusPx)?.[0] ?? "");
  const { set } = usePrefs.getState();
  return (
    <div className="space-y-4">
      <TabsBar value={preset} onChange={(v) => set({ radius: v as Prefs["radius"], radiusPx: undefined })}
        items={[{ id: "sharp", label: t("ap.radius.sharp") }, { id: "subtle", label: t("ap.radius.subtle") }, { id: "rounded-xs", label: t("ap.radius.rounded") }]} />
      <Slider label={t("ap.radius.fine")} value={px} min={0} max={28} step={1} onValueChange={(v) => set({ radiusPx: v })} format={(v) => `${v}px`} />
      <div aria-hidden className="flex items-center gap-3 rounded-xl border border-border bg-background p-3 transition-[border-radius]">
        <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-primary/12 text-lg transition-[border-radius]">🚀</div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="h-2.5 w-3/4 rounded-sm bg-muted transition-[border-radius]" />
          <div className="flex gap-1.5">
            <span className="rounded-pill bg-primary px-2.5 py-0.5 text-[11px] font-medium text-primary-foreground transition-[border-radius]">#react</span>
            <span className="rounded-pill border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground transition-[border-radius]">#next</span>
          </div>
        </div>
        <span className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-[border-radius]">{t("ap.radius.preview")}</span>
      </div>
    </div>
  );
}

/** Appearance group of the settings hub: the everyday controls up front, the rest one tap away. */
export function AppearanceSection() {
  const { t } = useT();
  const { inTelegram } = useTelegram();
  const p = usePrefs();
  const { set, setCode, setType } = usePrefs.getState();
  const [fonts, setFonts] = useState(false);
  useBackButton(fonts ? () => setFonts(false) : null);

  const themes = [
    { id: "system", label: t("ap.theme.system") }, { id: "light", label: t("ap.theme.light") }, { id: "dark", label: t("ap.theme.dark") },
    ...(inTelegram || p.theme === "telegram" ? [{ id: "telegram", label: "Telegram" }] : []),
  ];

  return (
    <>
      <Group title={t("set.appearance")}>
        <Row label={t("ap.theme")} stack>
          <TabsBar value={p.theme} onChange={(v) => transitionTheme(() => set({ theme: v as Prefs["theme"] }))} items={themes} />
        </Row>
        <Row label={t("ap.accent")} stack>
          <div role="radiogroup" aria-label={t("ap.accent")} className="flex flex-wrap gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a.id} type="button" role="radio" aria-checked={p.accent === a.id} aria-label={t(`ap.accent.${a.id}` as Key)} onClick={() => set({ accent: a.id })}
                className={cn("grid size-9 place-items-center rounded-full border-2 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", p.accent === a.id ? "border-foreground" : "border-transparent")}
              >
                <span className="size-6 rounded-full" style={{ background: a.css }} />
              </button>
            ))}
          </div>
        </Row>
        <Row label="" stack>
          <Slider label={t("ty.size")} value={p.type.baseSize} min={13} max={20} step={0.5} onValueChange={(v) => setType({ baseSize: v })} format={(v) => `${v}px`} />
        </Row>
        <Row label={t("ap.radius")} stack><RadiusControl /></Row>
        <button type="button" onClick={() => setFonts(true)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left outline-none active:bg-muted focus-visible:bg-muted">
          <Type className="size-[18px] shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1"><span className="block text-[length:calc(0.875rem*var(--fs-scale))] font-medium">{t("set.typography")}</span><span className="t-meta block truncate">{t("set.typographyHint")}</span></span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </Group>

      <Collapsible>
        <CollapsibleTrigger className="group flex w-full items-center justify-between rounded-lg px-1 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="t-overline">{t("set.more")}</span>
          <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-[panel-open]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-5 pt-2">
          <Group>
            <Row label={t("ap.density")} stack><Seg prop="density" options={[{ id: "compact", key: "ap.density.compact" }, { id: "comfortable", key: "ap.density.comfortable" }, { id: "spacious", key: "ap.density.spacious" }]} /></Row>
            <Row label={t("ap.motion")} hint={t("ap.motion.hint")} stack><Seg prop="motion" options={[{ id: "full", key: "ap.motion.full" }, { id: "reduced", key: "ap.motion.reduced" }, { id: "minimal", key: "ap.motion.minimal" }]} /></Row>
            <Row label={t("ap.beam")} hint={t("ap.beam.hint")}><Switch checked={p.borderBeam !== false} onCheckedChange={(v) => set({ borderBeam: v })} aria-label={t("ap.beam")} /></Row>
            <Row label={t("ap.showMeta")}><Switch checked={p.showMeta} onCheckedChange={(v) => set({ showMeta: v })} aria-label={t("ap.showMeta")} /></Row>
            <Row label={t("ap.showAvatars")}><Switch checked={p.showAvatars} onCheckedChange={(v) => set({ showAvatars: v })} aria-label={t("ap.showAvatars")} /></Row>
          </Group>
          <Group title={t("ap.code")}>
            <Row label={t("ap.code.theme")} stack>
              <TabsBar value={p.code.theme} onChange={(v) => setCode({ theme: v as Prefs["code"]["theme"] })} items={[{ id: "auto", label: t("ap.code.auto") }, { id: "dark", label: t("ap.theme.dark") }, { id: "light", label: t("ap.theme.light") }]} />
            </Row>
            <Row label={t("ap.code.lines")}><Switch checked={p.code.lineNumbers} onCheckedChange={(v) => setCode({ lineNumbers: v })} aria-label={t("ap.code.lines")} /></Row>
            <Row label={t("ap.code.wrap")}><Switch checked={p.code.wrap} onCheckedChange={(v) => setCode({ wrap: v })} aria-label={t("ap.code.wrap")} /></Row>
          </Group>
          <Group title={t("ap.a11y")}>
            <Row label={t("ap.contrast")} hint={t("ap.contrast.hint")}><Switch checked={p.contrast === "high"} onCheckedChange={(v) => set({ contrast: v ? "high" : "normal" })} aria-label={t("ap.contrast")} /></Row>
            <Row label={t("ap.focus")} hint={t("ap.focus.hint")}><Switch checked={p.focusRing === "always"} onCheckedChange={(v) => set({ focusRing: v ? "always" : "keyboard" })} aria-label={t("ap.focus")} /></Row>
          </Group>
          {/* wide-screen layout options are meaningless inside the phone Mini App */}
          <Group title={t("set.desktop")} className="hidden md:block">
            <Row label={t("ap.layout")} stack><Seg prop="layout" options={[{ id: "standard", key: "ap.layout.standard" }, { id: "wide", key: "ap.layout.wide" }, { id: "compact", key: "ap.layout.compact" }]} /></Row>
            <Row label={t("ap.sidebar")} stack><Seg prop="sidebar" options={[{ id: "auto", key: "ap.sidebar.auto" }, { id: "expanded", key: "ap.sidebar.expanded" }, { id: "collapsed", key: "ap.sidebar.collapsed" }]} /></Row>
            <Row label={t("ap.background")} stack><Seg prop="background" options={[{ id: "contrast", key: "ap.background.contrast" }, { id: "solid", key: "ap.background.solid" }]} /></Row>
          </Group>
        </CollapsibleContent>
      </Collapsible>

      <Drawer open={fonts} onOpenChange={setFonts}>
        <DrawerContent>
          <div className="px-4 pb-4 pt-1">
            <DrawerTitle className="pb-3 text-base font-semibold">{t("set.typography")}</DrawerTitle>
            <TypographyPanel />
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
