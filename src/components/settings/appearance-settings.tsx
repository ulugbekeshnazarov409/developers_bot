"use client";
import { RotateCcw } from "@/components/icons";
import { AppBar } from "@/components/app-bar";
import { Avatar } from "@/components/kit/avatar";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { TabsBar } from "@/components/kit/tabs";
import { Markdown } from "@/components/markdown/markdown";
import { PostRow } from "@/components/community/post-card";
import { useTelegram } from "@/components/telegram-provider";
import { useT, type Key } from "@/i18n";
import { transitionTheme } from "@/lib/theme";
import type { Prefs } from "@/lib/prefs-schema";
import type { Post } from "@/lib/types";
import { cn } from "@/lib/utils";
import { usePrefs } from "@/store/prefs-store";
import { Group, Row } from "./field";

const ACCENTS = [
  { id: "iris", css: "#5b5bd6" }, { id: "telegram", css: "linear-gradient(135deg,#3390ec,#8774e1)" }, { id: "neutral", css: "var(--foreground)" }, { id: "blue", css: "#3b82f6" }, { id: "violet", css: "#8b5cf6" },
  { id: "emerald", css: "#10b981" }, { id: "amber", css: "#f59e0b" }, { id: "rose", css: "#f43f5e" },
] as const;

const PREVIEW_POST: Post = {
  id: "preview", author: { id: "preview-author", name: "Madina Yusupova", username: null, role: "Mobile developer", photoUrl: null, level: "senior" }, channelId: "mobile",
  title: "Reanimated 4: shared values without re-renders", body: "A small pattern that removed **every** re-render from our list.\n\n```ts\nconst y = useSharedValue(0);\nconst style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));\n```",
  tags: ["expo", "reanimated"], createdAt: Date.now() - 2 * 3600_000, likes: 24, liked: false, saved: false, commentCount: 6, solvedCommentId: null, kind: "article",
};

function Seg<K extends keyof Prefs>({ prop, options }: { prop: K; options: { id: Prefs[K] & string; key: Key }[] }) {
  const { t } = useT();
  const value = usePrefs((s) => s[prop]) as string;
  return <TabsBar layoutId={`ap-${String(prop)}`} value={value} onChange={(v) => usePrefs.getState().set({ [prop]: v } as Partial<Prefs>)} items={options.map((o) => ({ id: o.id, label: t(o.key) }))} />;
}

export function AppearanceSettings() {
  const { t } = useT();
  const { inTelegram } = useTelegram();
  const p = usePrefs();
  const { set, setCode, setType, resetAll } = usePrefs.getState();

  const widthKey = p.type.readWidth <= 600 ? "narrow" : p.type.readWidth <= 760 ? "medium" : "wide";

  return (
    <>
      <AppBar title={t("ap.title")} back parent={{ label: t("nav.settings"), href: "/settings" }} actions={<Button size="sm" variant="ghost" onClick={resetAll}><RotateCcw className="size-4" /> {t("common.reset")}</Button>} />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 p-4 pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:p-6">
          <div className="space-y-6">
            <Group title={t("ap.theme")} hint={inTelegram ? undefined : t("ap.theme.telegramHint")}>
              <Row label="" stack>
                <TabsBar layoutId="ap-theme" value={p.theme} onChange={(v) => transitionTheme(() => set({ theme: v as Prefs["theme"] }))} items={[{ id: "dark", label: t("ap.theme.dark") }, { id: "light", label: t("ap.theme.light") }, { id: "system", label: t("ap.theme.system") }, { id: "telegram", label: t("ap.theme.telegram") }]} />
              </Row>
            </Group>

            <Group title={t("ap.style")} hint={t("ap.style.hint")}>
              <Row label="" stack>
                <TabsBar layoutId="ap-style" value={p.ui} onChange={(v) => set({ ui: v as Prefs["ui"] })} items={[{ id: "studio", label: t("ap.style.studio") }, { id: "expressive", label: t("ap.style.expressive") }, { id: "minimal", label: t("ap.style.minimal") }]} />
              </Row>
            </Group>

            <Group title={t("ap.accent")}>
              <Row label="" stack>
                <div role="radiogroup" aria-label={t("ap.accent")} className="flex flex-wrap items-center gap-2">
                  {ACCENTS.map((a) => (
                    <button key={a.id} role="radio" aria-checked={p.accent === a.id} aria-label={t(`ap.accent.${a.id}` as Key)} title={t(`ap.accent.${a.id}` as Key)} onClick={() => set({ accent: a.id })}
                      className={cn("grid size-8 place-items-center rounded-full border outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring", p.accent === a.id ? "scale-110 border-foreground" : "border-border")}>
                      <span className="size-5 rounded-full" style={{ background: a.css }} />
                    </button>
                  ))}
                  <button role="radio" aria-checked={p.accent === "custom"} aria-label={t("ap.accent.custom")} onClick={() => set({ accent: "custom" })} className={cn("grid size-8 place-items-center rounded-full border outline-none focus-visible:ring-2 focus-visible:ring-ring", p.accent === "custom" ? "scale-110 border-foreground" : "border-border")}>
                    <span className="size-5 rounded-full" style={{ background: p.customAccent }} />
                  </button>
                </div>
                {p.accent === "custom" && (
                  <label className="flex items-center gap-2.5">
                    <input type="color" value={p.customAccent} onChange={(e) => set({ customAccent: e.target.value })} aria-label={t("ap.accent.hex")} className="size-9 cursor-pointer rounded-md border border-border bg-transparent p-0.5" />
                    <input value={p.customAccent} onChange={(e) => /^#[0-9a-fA-F]{6}$/.test(e.target.value) && set({ customAccent: e.target.value })} aria-label={t("ap.accent.hex")} maxLength={7} className="h-9 w-28 rounded-md border border-border bg-surface px-2.5 font-mono text-[length:calc(0.8125rem*var(--fs-scale))] outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                  </label>
                )}
              </Row>
            </Group>

            <Group title={t("ap.density")}><Row label="" stack><Seg prop="density" options={[{ id: "compact", key: "ap.density.compact" }, { id: "comfortable", key: "ap.density.comfortable" }, { id: "spacious", key: "ap.density.spacious" }]} /></Row></Group>
            <Group title={t("ap.radius")}><Row label="" stack><Seg prop="radius" options={[{ id: "sharp", key: "ap.radius.sharp" }, { id: "subtle", key: "ap.radius.subtle" }, { id: "rounded", key: "ap.radius.rounded" }]} /></Row></Group>
            <Group title={t("ap.motion")} hint={t("ap.motion.hint")}><Row label="" stack><Seg prop="motion" options={[{ id: "full", key: "ap.motion.full" }, { id: "reduced", key: "ap.motion.reduced" }, { id: "minimal", key: "ap.motion.minimal" }]} /></Row></Group>
            <Group title={t("ap.layout")}><Row label="" stack><Seg prop="layout" options={[{ id: "standard", key: "ap.layout.standard" }, { id: "wide", key: "ap.layout.wide" }, { id: "compact", key: "ap.layout.compact" }]} /></Row></Group>
            <Group title={t("ap.sidebar")} hint={t("ap.sidebar.hint")}><Row label="" stack><Seg prop="sidebar" options={[{ id: "auto", key: "ap.sidebar.auto" }, { id: "expanded", key: "ap.sidebar.expanded" }, { id: "collapsed", key: "ap.sidebar.collapsed" }]} /></Row></Group>
            <Group title={t("ap.a11y")}>
              <Row label={t("ap.contrast")} hint={t("ap.contrast.hint")}><Switch checked={p.contrast === "high"} onCheckedChange={(v) => set({ contrast: v ? "high" : "normal" })} aria-label={t("ap.contrast")} /></Row>
              <Row label={t("ap.focus")} hint={t("ap.focus.hint")}><Switch checked={p.focusRing === "always"} onCheckedChange={(v) => set({ focusRing: v ? "always" : "keyboard" })} aria-label={t("ap.focus")} /></Row>
            </Group>
            <Group title={t("ap.background")}><Row label="" stack><Seg prop="background" options={[{ id: "contrast", key: "ap.background.contrast" }, { id: "solid", key: "ap.background.solid" }]} /></Row></Group>

            <Group title={t("ap.postWidth")}>
              <Row label="" stack>
                <TabsBar layoutId="ap-width" value={widthKey} onChange={(v) => setType({ readWidth: v === "narrow" ? 560 : v === "medium" ? 680 : 840 })} items={[{ id: "narrow", label: t("ap.width.narrow") }, { id: "medium", label: t("ap.width.medium") }, { id: "wide", label: t("ap.width.wide") }]} />
              </Row>
            </Group>

            <Group title={t("ap.code")}>
              <Row label={t("ap.code.theme")} stack>
                <TabsBar layoutId="ap-codetheme" value={p.code.theme} onChange={(v) => setCode({ theme: v as Prefs["code"]["theme"] })} items={[{ id: "auto", label: t("ap.code.auto") }, { id: "dark", label: t("ap.theme.dark") }, { id: "light", label: t("ap.theme.light") }]} />
              </Row>
              <Row label={t("ap.code.lines")}><Switch checked={p.code.lineNumbers} onCheckedChange={(v) => setCode({ lineNumbers: v })} aria-label={t("ap.code.lines")} /></Row>
              <Row label={t("ap.code.wrap")}><Switch checked={p.code.wrap} onCheckedChange={(v) => setCode({ wrap: v })} aria-label={t("ap.code.wrap")} /></Row>
            </Group>

            <Group>
              <Row label={t("ap.showMeta")}><Switch checked={p.showMeta} onCheckedChange={(v) => set({ showMeta: v })} aria-label={t("ap.showMeta")} /></Row>
              <Row label={t("ap.showAvatars")}><Switch checked={p.showAvatars} onCheckedChange={(v) => set({ showAvatars: v })} aria-label={t("ap.showAvatars")} /></Row>
            </Group>
            <p className="t-meta px-1 lg:hidden">{t("set.synced")}</p>
          </div>

          <div className="lg:sticky lg:top-4 lg:self-start">
            <div className="surface overflow-hidden rounded-lg">
              <p className="t-overline hairline-b bg-secondary/40 px-4 py-2">{t("ap.preview")}</p>
              <div className="pointer-events-none"><PostRow post={PREVIEW_POST} onOpen={() => {}} /></div>
              <div className="hairline-b flex items-center gap-3 px-4 py-3"><Avatar name="Dev Bot" id="devbot" /><div className="flex flex-wrap gap-2"><Button size="sm" noHaptic>{t("ch.join")}</Button><Button size="sm" variant="secondary" noHaptic>{t("mem.follow")}</Button><Button size="sm" variant="outline" noHaptic>{t("post.share")}</Button></div></div>
              <div className="px-4 py-3"><Markdown content={"> `inline code` · **bold** · [link](https://example.com)\n\n- [x] done\n- [ ] todo"} /></div>
            </div>
            <p className="t-meta mt-3 hidden px-1 lg:block">{t("set.synced")}</p>
          </div>
        </div>
      </div>
    </>
  );
}
