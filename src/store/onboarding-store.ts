"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Profile } from "./app-store";

/** In-progress onboarding. Persisted locally so closing Telegram resumes on the same step with the same answers. */
export type OnboardingDraft = Pick<Profile, "name" | "directions" | "headline" | "stack" | "level" | "goals">;
export const emptyDraft: OnboardingDraft = { name: "", directions: [], headline: "", stack: [], level: "middle", goals: [] };

type State = {
  /** 0 welcome · 1 about · 2 technologies · 3 experience & goals · 4 preparing */
  step: number;
  draft: OnboardingDraft;
  /** True once the user changed anything or advanced, so server data never overwrites local progress. */
  touched: boolean;
  patch: (p: Partial<OnboardingDraft>) => void;
  setStep: (n: number) => void;
  seed: (step: number, draft: Partial<OnboardingDraft>) => void;
  clear: () => void;
};

export const useOnboarding = create<State>()(
  persist(
    (set) => ({
      step: 0, draft: emptyDraft, touched: false,
      patch: (p) => set((s) => ({ draft: { ...s.draft, ...p }, touched: true })),
      setStep: (step) => set({ step, touched: true }),
      seed: (step, draft) => set((s) => (s.touched ? s : { step, draft: { ...s.draft, ...draft }, touched: true })),
      clear: () => set({ step: 0, draft: emptyDraft, touched: false }),
    }),
    { name: "devbot-onboarding", version: 1 },
  ),
);
