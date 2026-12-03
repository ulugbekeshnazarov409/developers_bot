"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { PREF_DEFAULTS, prefsSchema, upgradePrefs, TYPE_DEFAULTS, TYPE_PRESETS, type PresetId, type Prefs, type TypePrefs } from "@/lib/prefs-schema";

type State = Prefs & {
  /** shallow patch of top-level preferences */
  set: (patch: Partial<Omit<Prefs, "type" | "code" | "v" | "updatedAt" | "design">>) => void;
  setType: (patch: Partial<TypePrefs>) => void;
  setCode: (patch: Partial<Prefs["code"]>) => void;
  applyPreset: (id: PresetId) => void;
  resetType: () => void;
  resetAll: () => void;
  /** adopt a validated server copy when it is newer than the local one */
  hydrateFromServer: (remote: unknown) => void;
  snapshot: () => Prefs;
};

const pick = (s: State): Prefs => ({
  v: 1, updatedAt: s.updatedAt, design: s.design, theme: s.theme, ui: s.ui, sidebar: s.sidebar, contrast: s.contrast, focusRing: s.focusRing, accent: s.accent, customAccent: s.customAccent, density: s.density, radius: s.radius,
  motion: s.motion, layout: s.layout, background: s.background, showMeta: s.showMeta, showAvatars: s.showAvatars, code: s.code, type: s.type,
  radiusPx: s.radiusPx, tourDone: s.tourDone, borderBeam: s.borderBeam,
});

/** Local-first preference store (persisted); synced to the user profile by <PrefsSync/>. */
export const usePrefs = create<State>()(
  persist(
    (set, get) => ({
      ...PREF_DEFAULTS,
      set: (patch) => set({ ...patch, updatedAt: Date.now() }),
      setType: (patch) => set((s) => ({ type: { ...s.type, ...patch }, updatedAt: Date.now() })),
      setCode: (patch) => set((s) => ({ code: { ...s.code, ...patch }, updatedAt: Date.now() })),
      applyPreset: (id) => set((s) => ({ type: { ...TYPE_DEFAULTS, ...TYPE_PRESETS[id], codeSize: s.type.codeSize === TYPE_DEFAULTS.codeSize ? (TYPE_PRESETS[id].codeSize ?? TYPE_DEFAULTS.codeSize) : (TYPE_PRESETS[id].codeSize ?? s.type.codeSize) }, updatedAt: Date.now() })),
      resetType: () => set({ type: TYPE_DEFAULTS, updatedAt: Date.now() }),
      resetAll: () => set({ ...PREF_DEFAULTS, updatedAt: Date.now() }),
      hydrateFromServer: (remote) => {
        const parsed = prefsSchema.safeParse(remote);
        if (parsed.success && parsed.data.updatedAt > get().updatedAt) set({ ...upgradePrefs(parsed.data) });
      },
      snapshot: () => pick(get()),
    }),
    {
      name: "devbot-prefs",
      version: 1,
      partialize: (s) => pick(s),
      // forward-compatible merge: unknown/missing keys fall back to defaults
      merge: (persisted, current) => {
        const p = upgradePrefs((persisted ?? {}) as Partial<Prefs>);
        return { ...current, ...p, code: { ...current.code, ...p.code }, type: { ...current.type, ...p.type } };
      },
    },
  ),
);
