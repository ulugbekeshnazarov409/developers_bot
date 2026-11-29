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
  /** expressive = colourful Telegram-style look; minimal = restrained monochrome */
  ui: z.enum(["expressive", "minimal"]).default("expressive"),
  accent: z.enum(["telegram", "neutral", "blue", "violet", "emerald", "amber", "rose", "custom"]),
  customAccent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  density: z.enum(["compact", "comfortable", "spacious"]),
  radius: z.enum(["sharp", "subtle", "rounded"]),
  motion: z.enum(["full", "reduced", "minimal"]),
  layout: z.enum(["standard", "wide", "compact"]),
  background: z.enum(["solid", "contrast"]),
  showMeta: z.boolean(),
  showAvatars: z.boolean(),
  code: z.object({ theme: z.enum(["auto", "dark", "light"]), lineNumbers: z.boolean(), wrap: z.boolean() }),
  type: typeSchema,
});

export type Prefs = z.infer<typeof prefsSchema>;
export type TypePrefs = z.infer<typeof typeSchema>;

export const TYPE_DEFAULTS: TypePrefs = {
  ui: "inter", heading: "inter", body: "inter", code: "jetbrains-mono",
  weight: 400, baseSize: 16, headingScale: 1, lineHeight: 1.55, letterSpacing: 0, paragraphGap: 0.75, codeSize: 13, readWidth: 680, rendering: "antialiased",
};

export const PREF_DEFAULTS: Prefs = {
  v: 1, updatedAt: 0, theme: "system", ui: "expressive", accent: "telegram", customAccent: "#6366f1",
  density: "comfortable", radius: "rounded", motion: "full", layout: "standard", background: "contrast",
  showMeta: true, showAvatars: true, code: { theme: "auto", lineNumbers: false, wrap: false }, type: TYPE_DEFAULTS,
};

/** Typography presets (one-click font pairings + metrics). */
export type PresetId = "swiss" | "linear" | "editorial" | "classic" | "geometric" | "mono" | "reading" | "compact";
export const TYPE_PRESETS: Record<PresetId, Partial<TypePrefs>> = {
  swiss: { ui: "inter", heading: "inter", body: "inter", code: "jetbrains-mono", weight: 400, baseSize: 16, headingScale: 1.05, lineHeight: 1.5, letterSpacing: -0.01, paragraphGap: 0.7, readWidth: 680 },
  linear: { ui: "inter-tight", heading: "inter-tight", body: "inter", code: "geist-mono", weight: 500, baseSize: 15, headingScale: 1, lineHeight: 1.5, letterSpacing: -0.012, paragraphGap: 0.65, readWidth: 700 },
  editorial: { ui: "inter", heading: "space-grotesk", body: "ibm-plex-sans", code: "ibm-plex-mono", weight: 400, baseSize: 17, headingScale: 1.2, lineHeight: 1.7, letterSpacing: 0, paragraphGap: 1, readWidth: 640 },
  classic: { ui: "roboto", heading: "roboto", body: "roboto", code: "fira-code", weight: 400, baseSize: 16, headingScale: 1, lineHeight: 1.55, letterSpacing: 0, paragraphGap: 0.75, readWidth: 720 },
  geometric: { ui: "manrope", heading: "sora", body: "manrope", code: "jetbrains-mono", weight: 500, baseSize: 16, headingScale: 1.1, lineHeight: 1.55, letterSpacing: -0.005, paragraphGap: 0.8, readWidth: 680 },
  mono: { ui: "geist-mono", heading: "geist-mono", body: "ibm-plex-mono", code: "geist-mono", weight: 400, baseSize: 14, headingScale: 1, lineHeight: 1.6, letterSpacing: 0, paragraphGap: 0.8, readWidth: 720 },
  reading: { ui: "inter", heading: "inter", body: "onest", code: "jetbrains-mono", weight: 400, baseSize: 18, headingScale: 1.1, lineHeight: 1.75, letterSpacing: 0.005, paragraphGap: 1.1, readWidth: 620 },
  compact: { ui: "inter", heading: "inter", body: "inter", code: "jetbrains-mono", weight: 400, baseSize: 14, headingScale: 0.95, lineHeight: 1.4, letterSpacing: -0.005, paragraphGap: 0.5, codeSize: 12, readWidth: 760 },
};
