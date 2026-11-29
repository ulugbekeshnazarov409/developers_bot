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
  tone: string;
  language: string;
};

export type Message = { id: string; role: "user" | "assistant"; content: string };
export type Conversation = { id: string; title: string; messages: Message[]; updatedAt: number };

export const emptyProfile: Profile = {
  name: "", role: "", stack: [], level: "middle", goals: [], tone: "balanced", language: "uz",
};

type State = {
  onboarded: boolean;
  haptics: boolean;
  theme: ThemePref;
  setTheme: (t: ThemePref) => void;
  setLanguage: (l: string) => void;
  setHaptics: (v: boolean) => void;
  profile: Profile;
  conversations: Conversation[];
  activeId: string | null;
  completeOnboarding: (p: Profile) => void;
  resetAll: () => void;
  newConversation: () => string;
  setActive: (id: string) => void;
  addMessage: (convId: string, m: Message) => void;
  patchMessage: (convId: string, id: string, content: string) => void;
  deleteConversation: (id: string) => void;
};

const uid = () => Math.random().toString(36).slice(2, 10);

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
      conversations: [],
      activeId: null,
      completeOnboarding: (profile) => set({ profile, onboarded: true }),
      resetAll: () => set((s) => ({ onboarded: false, profile: { ...emptyProfile, language: s.profile.language }, conversations: [], activeId: null })),
      newConversation: () => {
        const id = uid();
        set((s) => ({
          conversations: [{ id, title: "Yangi suhbat", messages: [], updatedAt: Date.now() }, ...s.conversations],
          activeId: id,
        }));
        return id;
      },
      setActive: (id) => set({ activeId: id }),
      addMessage: (convId, m) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  messages: [...c.messages, m],
                  title: c.messages.length === 0 && m.role === "user" ? m.content.slice(0, 40) : c.title,
                  updatedAt: Date.now(),
                }
              : c,
          ),
        })),
      patchMessage: (convId, id, content) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === convId ? { ...c, messages: c.messages.map((m) => (m.id === id ? { ...m, content } : m)) } : c,
          ),
        })),
      deleteConversation: (id) =>
        set((s) => {
          const conversations = s.conversations.filter((c) => c.id !== id);
          return { conversations, activeId: s.activeId === id ? (conversations[0]?.id ?? null) : s.activeId };
        }),
    }),
    {
      name: "devbot-store",
      partialize: (s) => ({ onboarded: s.onboarded, haptics: s.haptics, theme: s.theme, profile: s.profile, conversations: s.conversations, activeId: s.activeId }),
    },
  ),
);
export const genId = uid;
