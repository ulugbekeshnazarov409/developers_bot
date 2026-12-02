/** Curated font library (metadata only — safe for server + client). */
/** "system" = the OS interface font (SF Pro / Segoe UI / Roboto) — zero download. */
export type FontCategory = "sans" | "mono" | "display";
export type FontMeta = {
  id: string;
  label: string;
  category: FontCategory;
  /** Has Cyrillic glyphs (Russian UI). Latin-only fonts fall back per-glyph. */
  cyrillic: boolean;
  /** "next" = bundled by next/font (self-hosted); "fontshare" = third-party CSS (loaded only if selected) */
  source: "preloaded" | "next" | "fontshare" | "system";
};

export const FONTS: FontMeta[] = [
  { id: "geist", label: "Geist", category: "sans", cyrillic: true, source: "preloaded" },
  { id: "inter", label: "Inter", category: "sans", cyrillic: true, source: "next" },
  { id: "system", label: "System", category: "sans", cyrillic: true, source: "system" },
  { id: "inter-tight", label: "Inter Tight", category: "sans", cyrillic: true, source: "next" },
  { id: "manrope", label: "Manrope", category: "sans", cyrillic: true, source: "next" },
  { id: "plus-jakarta-sans", label: "Plus Jakarta Sans", category: "sans", cyrillic: false, source: "next" },
  { id: "dm-sans", label: "DM Sans", category: "sans", cyrillic: false, source: "next" },
  { id: "sora", label: "Sora", category: "display", cyrillic: false, source: "next" },
  { id: "outfit", label: "Outfit", category: "display", cyrillic: false, source: "next" },
  { id: "space-grotesk", label: "Space Grotesk", category: "display", cyrillic: false, source: "next" },
  { id: "ibm-plex-sans", label: "IBM Plex Sans", category: "sans", cyrillic: true, source: "next" },
  { id: "roboto", label: "Roboto", category: "sans", cyrillic: true, source: "next" },
  { id: "onest", label: "Onest", category: "sans", cyrillic: true, source: "next" },
  { id: "urbanist", label: "Urbanist", category: "sans", cyrillic: false, source: "next" },
  { id: "general-sans", label: "General Sans", category: "sans", cyrillic: false, source: "fontshare" },
  { id: "instrument-sans", label: "Instrument Sans", category: "sans", cyrillic: false, source: "next" },
  { id: "geist-mono", label: "Geist Mono", category: "mono", cyrillic: true, source: "preloaded" },
  { id: "jetbrains-mono", label: "JetBrains Mono", category: "mono", cyrillic: true, source: "next" },
  { id: "ibm-plex-mono", label: "IBM Plex Mono", category: "mono", cyrillic: true, source: "next" },
  { id: "fira-code", label: "Fira Code", category: "mono", cyrillic: true, source: "next" },
  { id: "roboto-mono", label: "Roboto Mono", category: "mono", cyrillic: true, source: "next" },
];

export const FONT_IDS = FONTS.map((f) => f.id);
export const fontMeta = (id: string) => FONTS.find((f) => f.id === id);

const SANS_FALLBACK = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const MONO_FALLBACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
export const fallbackStack = (id: string) => (fontMeta(id)?.category === "mono" ? MONO_FALLBACK : SANS_FALLBACK);
