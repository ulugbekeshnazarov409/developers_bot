"use client";
import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { loadFont } from "@/lib/font-loader";
import { getTg } from "@/lib/telegram";
import { ACCENTS, applyTheme, onColor } from "@/lib/theme";
import { usePrefs } from "@/store/prefs-store";

/**
 * The single place where preferences become CSS: colour scheme, accent, density, radius, layout, motion,
 * and the whole typography token set. Fonts are loaded on demand (only the families currently selected).
 */
export function AppearanceApplier({ children }: { children: React.ReactNode }) {
  const p = usePrefs();
  const { theme, accent, customAccent, density, radius, radiusPx, borderBeam, motion, layout, background, sidebar, contrast, focusRing, showMeta, showAvatars, code, type } = p;

  // colour scheme (+ live OS / Telegram theme changes)
  useEffect(() => {
    const tg = getTg();
    const paint = () => applyTheme(theme, tg);
    paint();
    tg?.onEvent("themeChanged", paint);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", paint);
    return () => { tg?.offEvent("themeChanged", paint); mq.removeEventListener("change", paint); };
  }, [theme]);

  // accent colour: "iris"/"telegram" are light/dark-aware CSS presets ([data-accent]); "neutral" follows the foreground
  useEffect(() => {
    const root = document.documentElement.style;
    document.documentElement.dataset.accent = accent;
    if (accent === "iris" || accent === "telegram") { root.removeProperty("--primary"); root.removeProperty("--primary-foreground"); return; }
    if (accent === "neutral") { root.setProperty("--primary", "var(--foreground)"); root.setProperty("--primary-foreground", "var(--background)"); return; }
    const hex = accent === "custom" ? customAccent : ACCENTS[accent];
    if (!hex) return;
    root.setProperty("--primary", hex);
    root.setProperty("--primary-foreground", onColor(hex));
  }, [accent, customAccent]);

  // fine-tuned radius wins over the preset
  useEffect(() => {
    const s = document.documentElement.style;
    if (radiusPx == null) s.removeProperty("--radius"); else s.setProperty("--radius", `${radiusPx / 16}rem`);
  }, [radiusPx]);

  // discrete preferences → data attributes consumed by CSS
  useEffect(() => {
    const d = document.documentElement.dataset;
    d.density = density; d.radius = radius; d.layout = layout; d.bg = background; d.motion = motion;
    d.sidebar = sidebar; d.contrast = contrast; d.focus = focusRing;
    d.meta = showMeta ? "on" : "off"; d.avatars = showAvatars ? "on" : "off";
    d.codeTheme = code.theme; d.codeWrap = code.wrap ? "on" : "off"; d.codeLines = code.lineNumbers ? "on" : "off";
    d.rendering = type.rendering;
    d.beam = borderBeam === false ? "off" : "on";
  }, [density, radius, layout, background, motion, sidebar, contrast, focusRing, showMeta, showAvatars, code, type.rendering, borderBeam]);

  // typography metrics (instant)
  useEffect(() => {
    const s = document.documentElement.style;
    s.setProperty("--fw-base", String(type.weight));
    s.setProperty("--fs-scale", String(type.baseSize / 16));
    s.setProperty("--hs", String(type.headingScale));
    s.setProperty("--lh", String(type.lineHeight));
    s.setProperty("--ls", `${type.letterSpacing}em`);
    s.setProperty("--pgap", `${type.paragraphGap}em`);
    s.setProperty("--code-fs", `${type.codeSize}px`);
    s.setProperty("--read-w", `${type.readWidth}px`);
  }, [type.weight, type.baseSize, type.headingScale, type.lineHeight, type.letterSpacing, type.paragraphGap, type.codeSize, type.readWidth]);

  // font families (on demand)
  useEffect(() => {
    let live = true;
    const apply = (varName: string, id: string) => loadFont(id).then((fam) => { if (live) document.documentElement.style.setProperty(varName, fam); });
    apply("--font-ui", type.ui); apply("--font-heading", type.heading); apply("--font-body", type.body); apply("--font-code", type.code);
    return () => { live = false; };
  }, [type.ui, type.heading, type.body, type.code]);

  return <MotionConfig reducedMotion={motion === "full" ? "user" : "always"}>{children}</MotionConfig>;
}
