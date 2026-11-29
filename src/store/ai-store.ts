"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AiMessage } from "@/lib/ai/provider";

export type Conversation = { id: string; title: string; messages: AiMessage[]; updatedAt: number };
const uid = () => Math.random().toString(36).slice(2, 10);

type State = {
  conversations: Conversation[];
  activeId: string | null;
  newConversation: () => string;
  select: (id: string) => void;
  remove: (id: string) => void;
  append: (convId: string, m: AiMessage) => void;
  patch: (convId: string, id: string, content: string) => void;
  removeMessage: (convId: string, id: string) => void;
  truncateAfter: (convId: string, id: string) => void;
};

const map = (s: State, convId: string, fn: (c: Conversation) => Conversation) => ({ conversations: s.conversations.map((c) => (c.id === convId ? fn(c) : c)) });

/** Local conversation history for the assistant (provider-agnostic). */
export const useAi = create<State>()(
  persist(
    (set) => ({
      conversations: [], activeId: null,
      newConversation: () => { const id = uid(); set((s) => ({ conversations: [{ id, title: "", messages: [], updatedAt: Date.now() }, ...s.conversations], activeId: id })); return id; },
      select: (id) => set({ activeId: id }),
      remove: (id) => set((s) => { const conversations = s.conversations.filter((c) => c.id !== id); return { conversations, activeId: s.activeId === id ? (conversations[0]?.id ?? null) : s.activeId }; }),
      append: (convId, m) => set((s) => map(s, convId, (c) => ({ ...c, messages: [...c.messages, m], title: c.title || (m.role === "user" ? m.content.slice(0, 48) : c.title), updatedAt: Date.now() }))),
      patch: (convId, id, content) => set((s) => map(s, convId, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === id ? { ...m, content } : m)) }))),
      removeMessage: (convId, id) => set((s) => map(s, convId, (c) => ({ ...c, messages: c.messages.filter((m) => m.id !== id) }))),
      truncateAfter: (convId, id) => set((s) => map(s, convId, (c) => { const i = c.messages.findIndex((m) => m.id === id); return i < 0 ? c : { ...c, messages: c.messages.slice(0, i + 1) }; })),
    }),
    { name: "devbot-ai", version: 1 },
  ),
);
export const aiId = uid;
