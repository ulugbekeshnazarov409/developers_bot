"use client";
import { create } from "zustand";
import { api } from "@/lib/api";
import type { PostMedia, StoryGroup } from "@/lib/types";

type StoryState = {
  groups: StoryGroup[] | null;
  /** index of the group open in the full-screen viewer, or null */
  viewing: number | null;
  /** +1 when moving forward between authors, -1 backwards (drives the cube transition) */
  dir: 1 | -1;
  load: () => Promise<void>;
  open: (i: number | null) => void;
  publish: (media: PostMedia, caption?: string) => Promise<void>;
  editCaption: (storyId: string, caption: string) => Promise<void>;
  markSeen: (storyId: string) => void;
  remove: (storyId: string) => Promise<void>;
  toggleLike: (storyId: string) => void;
  reply: (storyId: string, text: string) => Promise<void>;
};

export const useStories = create<StoryState>((set, get) => ({
  groups: null, viewing: null, dir: 1,
  load: async () => { try { set({ groups: await api<StoryGroup[]>("/stories") }); } catch { if (!get().groups) set({ groups: [] }); } },
  open: (viewing) => set((s) => ({ viewing, dir: viewing != null && s.viewing != null && viewing < s.viewing ? -1 : 1 })),
  publish: async (media, caption = "") => { await api("/stories", { method: "POST", json: { mediaId: media.id, caption } }); await get().load(); },
  editCaption: async (storyId, caption) => {
    await api(`/stories/${storyId}`, { method: "PATCH", json: { caption } });
    set((s) => ({ groups: s.groups?.map((g) => ({ ...g, stories: g.stories.map((x) => (x.id === storyId ? { ...x, caption: caption.trim() } : x)) })) ?? null }));
  },
  markSeen: (storyId) => {
    set((s) => ({ groups: s.groups?.map((g) => { const stories = g.stories.map((x) => (x.id === storyId ? { ...x, viewed: true } : x)); return { ...g, stories, seen: stories.every((x) => x.viewed) }; }) ?? null }));
    void api(`/stories/${storyId}`, { method: "POST" }).catch(() => null);
  },
  toggleLike: (storyId) => {
    const cur = get().groups?.flatMap((g) => g.stories).find((x) => x.id === storyId);
    if (!cur) return;
    const apply = (liked: boolean) => set((s) => ({ groups: s.groups?.map((g) => ({ ...g, stories: g.stories.map((x) => (x.id === storyId ? { ...x, liked } : x)) })) ?? null }));
    apply(!cur.liked);
    api(`/stories/${storyId}/like`, { method: cur.liked ? "DELETE" : "PUT" }).catch(() => apply(cur.liked));
  },
  reply: async (storyId, text) => { await api(`/stories/${storyId}/reply`, { method: "POST", json: { text } }); },
  remove: async (storyId) => {
    await api(`/stories/${storyId}`, { method: "DELETE" });
    set({ viewing: null });
    await get().load();
  },
}));
