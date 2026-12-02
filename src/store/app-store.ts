"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemePref = "system" | "light" | "dark";

export type Profile = {
  name: string;
  role: string;
  stack: string[];
  level: string;
  goals: string[];
  directions: string[];
  headline: string;
  tone: string;
  language: string;
};


export const emptyProfile: Profile = {
  name: "", role: "", stack: [], level: "middle", goals: [], directions: [], headline: "", tone: "balanced", language: "uz",
};

type State = {
  onboarded: boolean;
  haptics: boolean;
  theme: ThemePref;
  setTheme: (t: ThemePref) => void;
  setLanguage: (l: string) => void;
  setHaptics: (v: boolean) => void;
  profile: Profile;
  completeOnboarding: (p: Profile) => void;
  resetAll: () => void;
};

export const useApp = create<State>()(
  persist(
    (set) => ({
      onboarded: false,
      haptics: true,
      theme: "system",
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set((s) => ({ profile: { ...s.profile, language } })),
      setHaptics: (haptics) => set({ haptics }),
      profile: emptyProfile,
      completeOnboarding: (profile) => set({ profile, onboarded: true }),
      resetAll: () => set((s) => ({ onboarded: false, profile: { ...emptyProfile, language: s.profile.language } })),
    }),
    {
      name: "devbot-store",
      partialize: (s) => ({ onboarded: s.onboarded, haptics: s.haptics, theme: s.theme, profile: s.profile }),
    },
  ),
);
