"use client";
import { fallbackStack, fontMeta } from "@/lib/fonts";

/**
 * On-demand font loading. Only the families a user actually selects are fetched:
 *  - Geist + Geist Mono are preloaded in the root layout; Inter + JetBrains Mono are declared there too
 *    (CSS variables) but only downloaded once a rule actually uses them.
 *  - Every other family is a separate `next/font/google` module, code-split behind a dynamic import
 *    (self-hosted by Next.js — no browser requests to Google).
 *  - General Sans is not on Google Fonts; its Fontshare stylesheet is injected only when selected.
 */
const loaders: Record<string, () => Promise<{ font: { style: { fontFamily: string } } }>> = {
  "inter-tight": () => import("@/fonts/inter-tight"),
  manrope: () => import("@/fonts/manrope"),
  "plus-jakarta-sans": () => import("@/fonts/plus-jakarta-sans"),
  "dm-sans": () => import("@/fonts/dm-sans"),
  sora: () => import("@/fonts/sora"),
  outfit: () => import("@/fonts/outfit"),
  "space-grotesk": () => import("@/fonts/space-grotesk"),
  "ibm-plex-sans": () => import("@/fonts/ibm-plex-sans"),
  roboto: () => import("@/fonts/roboto"),
  onest: () => import("@/fonts/onest"),
  urbanist: () => import("@/fonts/urbanist"),
  "instrument-sans": () => import("@/fonts/instrument-sans"),
  "ibm-plex-mono": () => import("@/fonts/ibm-plex-mono"),
  "fira-code": () => import("@/fonts/fira-code"),
  "roboto-mono": () => import("@/fonts/roboto-mono"),
  "google-sans": () => import("@/fonts/google-sans"),
  nunito: () => import("@/fonts/nunito"),
  rubik: () => import("@/fonts/rubik"),
  montserrat: () => import("@/fonts/montserrat"),
  ubuntu: () => import("@/fonts/ubuntu"),
  "exo-2": () => import("@/fonts/exo-2"),
  comfortaa: () => import("@/fonts/comfortaa"),
  "comic-relief": () => import("@/fonts/comic-relief"),
  "comic-neue": () => import("@/fonts/comic-neue"),
  "shantell-sans": () => import("@/fonts/shantell-sans"),
  "balsamiq-sans": () => import("@/fonts/balsamiq-sans"),
  pangolin: () => import("@/fonts/pangolin"),
  neucha: () => import("@/fonts/neucha"),
  caveat: () => import("@/fonts/caveat"),
  "bad-script": () => import("@/fonts/bad-script"),
  "marck-script": () => import("@/fonts/marck-script"),
  pacifico: () => import("@/fonts/pacifico"),
  lobster: () => import("@/fonts/lobster"),
  "great-vibes": () => import("@/fonts/great-vibes"),
  "amatic-sc": () => import("@/fonts/amatic-sc"),
  "dancing-script": () => import("@/fonts/dancing-script"),
  "permanent-marker": () => import("@/fonts/permanent-marker"),
  "playfair-display": () => import("@/fonts/playfair-display"),
  lora: () => import("@/fonts/lora"),
  "pt-serif": () => import("@/fonts/pt-serif"),
  "cormorant-garamond": () => import("@/fonts/cormorant-garamond"),
  philosopher: () => import("@/fonts/philosopher"),
  kurale: () => import("@/fonts/kurale"),
  "russo-one": () => import("@/fonts/russo-one"),
  "press-start-2p": () => import("@/fonts/press-start-2p"),
};

const cache = new Map<string, Promise<string>>();

/** Resolves to a complete CSS `font-family` value (selected family + metric-compatible fallbacks). */
export function loadFont(id: string): Promise<string> {
  const hit = cache.get(id);
  if (hit) return hit;
  const meta = fontMeta(id);
  const fb = fallbackStack(id);
  let p: Promise<string>;

  if (id === "geist") p = Promise.resolve(`var(--font-geist), ${fb}`);
  else if (id === "geist-mono") p = Promise.resolve(`var(--font-geist-mono), ${fb}`);
  else if (id === "inter") p = Promise.resolve(`var(--font-inter), ${fb}`);
  else if (id === "jetbrains-mono") p = Promise.resolve(`var(--font-jetbrains), ${fb}`);
  else if (meta?.source === "system") p = Promise.resolve(fb);
  else if (meta?.source === "fontshare") {
    p = new Promise((resolve) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600,700&display=swap";
      link.onload = () => resolve(`"General Sans", ${fb}`);
      link.onerror = () => resolve(fb);
      document.head.appendChild(link);
    });
  } else if (loaders[id]) {
    p = loaders[id]().then((m) => `${m.font.style.fontFamily}, ${fb}`).catch(() => fb);
  } else p = Promise.resolve(fb);

  cache.set(id, p);
  return p;
}
