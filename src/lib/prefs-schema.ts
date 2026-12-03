import { z } from "zod";
import { FONT_IDS } from "@/lib/fonts";

const fontId = z.enum(FONT_IDS as [string, ...string[]]);

export const typeSchema = z.object({
  ui: fontId, heading: fontId, body: fontId, code: fontId,
  weight: z.number().min(300).max(700),
  baseSize: z.number().min(13).max(20),
  headingScale: z.number().min(0.85).max(1.4),
  lineHeight: z.number().min(1.25).max(2),
  letterSpacing: z.number().min(-0.04).max(0.08),
  paragraphGap: z.number().min(0.3).max(1.8),
  codeSize: z.number().min(11).max(18),
  readWidth: z.number().min(480).max(960),
  rendering: z.enum(["auto", "antialiased", "legibility"]),
});

export const prefsSchema = z.object({
  v: z.literal(1),
  updatedAt: z.number(),
  theme: z.enum(["dark", "light", "system", "telegram"]),
  /** Design revision the prefs were last upgraded to (see upgradePrefs). */
  design: z.number().default(1),
  /** Single design language now; legacy "expressive"/"minimal" values from older clients collapse to studio. */
  ui: z.literal("studio").catch("studio").default("studio"),
  accent: z.enum(["iris", "telegram", "neutral", "blue", "violet", "emerald", "amber", "rose", "custom"]),
  customAccent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  density: z.enum(["compact", "comfortable", "spacious"]),
  radius: z.enum(["sharp", "subtle", "rounded"]),
  /** Fine-tuned corner radius in px (0–28); overrides the `radius` preset when set. */
  radiusPx: z.number().min(0).max(28).optional(),
  /** First-run appearance tour (theme · corners · font) finished or skipped. */
  tourDone: z.boolean().optional(),
  /** Animated light beam travelling around cards, buttons and tab bars (on unless switched off). */
  borderBeam: z.boolean().optional(),
  motion: z.enum(["full", "reduced", "minimal"]),
  layout: z.enum(["standard", "wide", "compact"]),
  background: z.enum(["solid", "contrast"]),
  /** Desktop sidebar: expanded (labels), collapsed (icon rail), auto (rail on laptops, labels on wide screens) */
  sidebar: z.enum(["auto", "expanded", "collapsed"]).default("auto"),
  contrast: z.enum(["normal", "high"]).default("normal"),
  /** "always" shows focus rings on mouse interaction too (keyboard users always get them) */
  focusRing: z.enum(["keyboard", "always"]).default("keyboard"),
  showMeta: z.boolean(),
  showAvatars: z.boolean(),
  code: z.object({ theme: z.enum(["auto", "dark", "light"]), lineNumbers: z.boolean(), wrap: z.boolean() }),
  type: typeSchema,
});

export type Prefs = z.infer<typeof prefsSchema>;
export type TypePrefs = z.infer<typeof typeSchema>;

export const TYPE_DEFAULTS: TypePrefs = {
  ui: "geist", heading: "geist", body: "geist", code: "geist-mono",
  weight: 400, baseSize: 15, headingScale: 1, lineHeight: 1.55, letterSpacing: -0.005, paragraphGap: 0.75, codeSize: 13, readWidth: 680, rendering: "antialiased",
};

export const PREF_DEFAULTS: Prefs = {
  v: 1, updatedAt: 0, design: 2, theme: "system", ui: "studio", accent: "iris", customAccent: "#6366f1",
  sidebar: "auto", contrast: "normal", focusRing: "keyboard",
  density: "comfortable", radius: "rounded", motion: "full", layout: "standard", background: "contrast",
  showMeta: true, showAvatars: true, code: { theme: "auto", lineNumbers: false, wrap: false }, type: TYPE_DEFAULTS,
};

export const DESIGN_REVISION = 2;

/**
 * Moves prefs saved by an older design revision onto the new defaults, but only where the user had kept the
 * old default (a deliberate choice is never overwritten).
 */
export function upgradePrefs<T extends Partial<Prefs>>(p: T): T {
  if ((p.design ?? 1) >= DESIGN_REVISION) return p;
  const out: Partial<Prefs> = { ...p, design: DESIGN_REVISION };
  out.ui = "studio";
  if (!p.accent || p.accent === "telegram") out.accent = "iris";
  if (p.type) {
    const t = { ...p.type };
    if (t.ui === "inter" && t.heading === "inter" && t.body === "inter") { t.ui = "geist"; t.heading = "geist"; t.body = "geist"; }
    if (t.code === "jetbrains-mono") t.code = "geist-mono";
    out.type = t;
  }
  return out as T;
}

/** Typography presets (one-click font pairings + metrics). */
export type PresetId = "studio" | "swiss" | "linear" | "editorial" | "classic" | "geometric" | "mono" | "reading" | "compact";
export const TYPE_PRESETS: Record<PresetId, Partial<TypePrefs>> = {
  studio: { ui: "geist", heading: "geist", body: "geist", code: "geist-mono", weight: 400, baseSize: 15, headingScale: 1, lineHeight: 1.55, letterSpacing: -0.005, paragraphGap: 0.75, readWidth: 680 },
  swiss: { ui: "inter", heading: "inter", body: "inter", code: "jetbrains-mono", weight: 400, baseSize: 16, headingScale: 1.05, lineHeight: 1.5, letterSpacing: -0.01, paragraphGap: 0.7, readWidth: 680 },
  linear: { ui: "inter-tight", heading: "inter-tight", body: "inter", code: "geist-mono", weight: 500, baseSize: 15, headingScale: 1, lineHeight: 1.5, letterSpacing: -0.012, paragraphGap: 0.65, readWidth: 700 },
  editorial: { ui: "inter", heading: "space-grotesk", body: "ibm-plex-sans", code: "ibm-plex-mono", weight: 400, baseSize: 17, headingScale: 1.2, lineHeight: 1.7, letterSpacing: 0, paragraphGap: 1, readWidth: 640 },
  classic: { ui: "roboto", heading: "roboto", body: "roboto", code: "fira-code", weight: 400, baseSize: 16, headingScale: 1, lineHeight: 1.55, letterSpacing: 0, paragraphGap: 0.75, readWidth: 720 },
  geometric: { ui: "manrope", heading: "sora", body: "manrope", code: "jetbrains-mono", weight: 500, baseSize: 16, headingScale: 1.1, lineHeight: 1.55, letterSpacing: -0.005, paragraphGap: 0.8, readWidth: 680 },
  mono: { ui: "geist-mono", heading: "geist-mono", body: "ibm-plex-mono", code: "geist-mono", weight: 400, baseSize: 14, headingScale: 1, lineHeight: 1.6, letterSpacing: 0, paragraphGap: 0.8, readWidth: 720 },
  reading: { ui: "inter", heading: "inter", body: "onest", code: "jetbrains-mono", weight: 400, baseSize: 18, headingScale: 1.1, lineHeight: 1.75, letterSpacing: 0.005, paragraphGap: 1.1, readWidth: 620 },
  compact: { ui: "inter", heading: "inter", body: "inter", code: "jetbrains-mono", weight: 400, baseSize: 14, headingScale: 0.95, lineHeight: 1.4, letterSpacing: -0.005, paragraphGap: 0.5, codeSize: 12, readWidth: 760 },
};
