"use client";
import { create } from "zustand";
import { api } from "@/lib/api";
import type { PostMedia, Story, StoryGroup, StoryLink } from "@/lib/types";

type StoryState = {
  groups: StoryGroup[] | null;
  /** index of the group open in the full-screen viewer, or null */
  viewing: number | null;
  /** +1 when moving forward between authors, -1 backwards (drives the cube transition) */
  dir: 1 | -1;
  /** a one-off list played instead of the feed groups (profile highlights) */
  playlist: StoryGroup[] | null;
  /** story to start on when opening a playlist */
  start: number | null;
  load: () => Promise<void>;
  open: (i: number | null) => void;
  /** opens `group` alone in the viewer, starting at story `start` */
  play: (group: StoryGroup, start: number) => void;
  publish: (media: PostMedia, caption?: string, link?: StoryLink | null) => Promise<void>;
  setHighlight: (storyId: string, on: boolean) => Promise<void>;
  /** bumps when a highlight changes so profile rows refetch */
  highlightsRev: number;
  editCaption: (storyId: string, caption: string) => Promise<void>;
  markSeen: (storyId: string) => void;
  remove: (storyId: string) => Promise<void>;
  toggleLike: (storyId: string) => void;
  reply: (storyId: string, text: string) => Promise<void>;
};

/** Applies `fn` to one story wherever it is shown (feed groups and the open playlist). */
const patchStory = (s: StoryState, storyId: string, fn: (x: Story) => Story) => {
  const map = (gs: StoryGroup[] | null) => gs?.map((g) => {
    if (!g.stories.some((x) => x.id === storyId)) return g;
    const stories = g.stories.map((x) => (x.id === storyId ? fn(x) : x));
    return { ...g, stories, seen: stories.every((x) => x.viewed) };
  }) ?? null;
  return { groups: map(s.groups), playlist: map(s.playlist) };
};

export const useStories = create<StoryState>((set, get) => ({
  groups: null, viewing: null, dir: 1, playlist: null, start: null, highlightsRev: 0,
  load: async () => { try { set({ groups: await api<StoryGroup[]>("/stories") }); } catch { if (!get().groups) set({ groups: [] }); } },
  open: (viewing) => set((s) => ({ viewing, dir: viewing != null && s.viewing != null && viewing < s.viewing ? -1 : 1, ...(viewing == null && { playlist: null, start: null }) })),
  play: (group, start) => set({ playlist: [group], start, viewing: 0, dir: 1 }),
  publish: async (media, caption = "", link = null) => { await api("/stories", { method: "POST", json: { mediaId: media.id, caption, link } }); await get().load(); },
  setHighlight: async (storyId, on) => {
    await api(`/stories/${storyId}`, { method: "PATCH", json: { highlight: on } });
    set((s) => ({ ...patchStory(s, storyId, (x) => ({ ...x, highlight: on })), highlightsRev: s.highlightsRev + 1 }));
  },
  editCaption: async (storyId, caption) => {
    await api(`/stories/${storyId}`, { method: "PATCH", json: { caption } });
    set((s) => patchStory(s, storyId, (x) => ({ ...x, caption: caption.trim() })));
  },
  markSeen: (storyId) => {
    const cur = [...(get().groups ?? []), ...(get().playlist ?? [])].flatMap((g) => g.stories).find((x) => x.id === storyId);
    if (cur?.viewed) return;
    set((s) => patchStory(s, storyId, (x) => ({ ...x, viewed: true })));
    void api(`/stories/${storyId}`, { method: "POST" }).catch(() => null);
  },
  toggleLike: (storyId) => {
    const cur = [...(get().groups ?? []), ...(get().playlist ?? [])].flatMap((g) => g.stories).find((x) => x.id === storyId);
    if (!cur) return;
    const apply = (liked: boolean) => set((s) => patchStory(s, storyId, (x) => ({ ...x, liked })));
    apply(!cur.liked);
    api(`/stories/${storyId}/like`, { method: cur.liked ? "DELETE" : "PUT" }).catch(() => apply(cur.liked));
  },
  reply: async (storyId, text) => { await api(`/stories/${storyId}/reply`, { method: "POST", json: { text } }); },
  remove: async (storyId) => {
    await api(`/stories/${storyId}`, { method: "DELETE" });
    set((s) => ({ viewing: null, playlist: null, start: null, highlightsRev: s.highlightsRev + 1 }));
    await get().load();
  },
}));
