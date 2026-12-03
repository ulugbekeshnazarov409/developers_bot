/** Curated font library (metadata only — safe for server + client). */
/** "system" = the OS interface font (SF Pro / Segoe UI / Roboto) — zero download. */
export type FontCategory = "sans" | "mono" | "display" | "fun" | "script" | "serif";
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
  // Friendly / Google
  { id: "google-sans", label: "Google Sans", category: "sans", cyrillic: true, source: "next" },
  { id: "nunito", label: "Nunito", category: "sans", cyrillic: true, source: "next" },
  { id: "rubik", label: "Rubik", category: "sans", cyrillic: true, source: "next" },
  { id: "montserrat", label: "Montserrat", category: "sans", cyrillic: true, source: "next" },
  { id: "ubuntu", label: "Ubuntu", category: "sans", cyrillic: true, source: "next" },
  { id: "exo-2", label: "Exo 2", category: "display", cyrillic: true, source: "next" },
  { id: "comfortaa", label: "Comfortaa", category: "display", cyrillic: true, source: "next" },
  { id: "russo-one", label: "Russo One", category: "display", cyrillic: true, source: "next" },
  { id: "press-start-2p", label: "Press Start 2P (pixel)", category: "display", cyrillic: true, source: "next" },
  // Comic / playful
  { id: "comic-relief", label: "Comic Relief (Comic Sans)", category: "fun", cyrillic: true, source: "next" },
  { id: "comic-neue", label: "Comic Neue", category: "fun", cyrillic: false, source: "next" },
  { id: "shantell-sans", label: "Shantell Sans", category: "fun", cyrillic: true, source: "next" },
  { id: "balsamiq-sans", label: "Balsamiq Sans", category: "fun", cyrillic: true, source: "next" },
  { id: "pangolin", label: "Pangolin", category: "fun", cyrillic: true, source: "next" },
  { id: "neucha", label: "Neucha", category: "fun", cyrillic: true, source: "next" },
  { id: "amatic-sc", label: "Amatic SC", category: "fun", cyrillic: true, source: "next" },
  { id: "permanent-marker", label: "Permanent Marker", category: "fun", cyrillic: false, source: "next" },
  // Handwritten / script (italic)
  { id: "caveat", label: "Caveat", category: "script", cyrillic: true, source: "next" },
  { id: "bad-script", label: "Bad Script", category: "script", cyrillic: true, source: "next" },
  { id: "marck-script", label: "Marck Script", category: "script", cyrillic: true, source: "next" },
  { id: "pacifico", label: "Pacifico", category: "script", cyrillic: true, source: "next" },
  { id: "lobster", label: "Lobster", category: "script", cyrillic: true, source: "next" },
  { id: "great-vibes", label: "Great Vibes", category: "script", cyrillic: true, source: "next" },
  { id: "dancing-script", label: "Dancing Script", category: "script", cyrillic: false, source: "next" },
  // Serif
  { id: "playfair-display", label: "Playfair Display", category: "serif", cyrillic: true, source: "next" },
  { id: "lora", label: "Lora", category: "serif", cyrillic: true, source: "next" },
  { id: "pt-serif", label: "PT Serif", category: "serif", cyrillic: true, source: "next" },
  { id: "cormorant-garamond", label: "Cormorant Garamond", category: "serif", cyrillic: true, source: "next" },
  { id: "philosopher", label: "Philosopher", category: "serif", cyrillic: true, source: "next" },
  { id: "kurale", label: "Kurale", category: "serif", cyrillic: true, source: "next" },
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
const SERIF_FALLBACK = 'ui-serif, Georgia, Cambria, "Times New Roman", serif';
const SCRIPT_FALLBACK = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
export const fallbackStack = (id: string) => {
  const c = fontMeta(id)?.category;
  return c === "mono" ? MONO_FALLBACK : c === "serif" ? SERIF_FALLBACK : c === "script" ? SCRIPT_FALLBACK : SANS_FALLBACK;
};
