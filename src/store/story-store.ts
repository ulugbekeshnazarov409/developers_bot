"use client";
import { create } from "zustand";
import { api } from "@/lib/api";
import type { PostMedia, StoryGroup } from "@/lib/types";

type StoryState = {
  groups: StoryGroup[] | null;
  /** index of the group open in the full-screen viewer, or null */
  viewing: number | null;
  load: () => Promise<void>;
  open: (i: number | null) => void;
  publish: (media: PostMedia) => Promise<void>;
  markSeen: (storyId: string) => void;
  remove: (storyId: string) => Promise<void>;
};

export const useStories = create<StoryState>((set, get) => ({
  groups: null, viewing: null,
  load: async () => { try { set({ groups: await api<StoryGroup[]>("/stories") }); } catch { if (!get().groups) set({ groups: [] }); } },
  open: (viewing) => set({ viewing }),
  publish: async (media) => { await api("/stories", { method: "POST", json: { mediaId: media.id } }); await get().load(); },
  markSeen: (storyId) => {
    set((s) => ({ groups: s.groups?.map((g) => { const stories = g.stories.map((x) => (x.id === storyId ? { ...x, viewed: true } : x)); return { ...g, stories, seen: stories.every((x) => x.viewed) }; }) ?? null }));
    void api(`/stories/${storyId}`, { method: "POST" }).catch(() => null);
  },
  remove: async (storyId) => {
    await api(`/stories/${storyId}`, { method: "DELETE" });
    set({ viewing: null });
    await get().load();
  },
}));
