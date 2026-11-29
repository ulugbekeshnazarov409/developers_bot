"use client";
import { create } from "zustand";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { tNow } from "@/i18n";
import type { Bootstrap, Channel, Comment, CommunityEvent, Me, Member, Post } from "@/lib/types";

export type PostInput = { channelId: string; title: string; body: string; tags: string[] };

type State = {
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  me: Me | null;
  channels: Channel[];
  posts: Post[];
  comments: Record<string, Comment[]>;
  members: Member[];
  events: CommunityEvent[];

  load: () => Promise<void>;
  updateMe: (patch: Partial<Pick<Me, "name" | "bio" | "city" | "stack" | "role">>) => Promise<void>;
  deleteAccount: () => Promise<void>;
  addPost: (input: PostInput) => Promise<Post>;
  editPost: (id: string, input: Partial<PostInput>) => Promise<void>;
  removePost: (id: string) => Promise<void>;
  addComment: (postId: string, body: string) => Promise<void>;
  editComment: (id: string, body: string) => Promise<void>;
  removeComment: (id: string) => Promise<void>;
  toggleLike: (id: string) => void;
  toggleSave: (id: string) => void;
  toggleJoin: (id: string) => void;
  toggleFollow: (id: string) => void;
  toggleRsvp: (id: string) => void;
};

const msg = (e: unknown) => (e instanceof ApiError ? e.message : tNow("err.network"));
const groupComments = (list: Comment[]) => list.reduce<Record<string, Comment[]>>((acc, c) => ((acc[c.postId] ??= []).push(c), acc), {});

export const useCommunity = create<State>()((set, get) => {
  /** Optimistic update: apply now, send request, roll back (and toast) on failure. */
  const optimistic = (apply: () => void, request: () => Promise<unknown>, rollback: () => void) => {
    apply();
    request().catch((e) => { rollback(); toast.error(msg(e)); });
  };
  const patchPost = (id: string, fn: (p: Post) => Post) => set((s) => ({ posts: s.posts.map((p) => (p.id === id ? fn(p) : p)) }));

  return {
    status: "idle", error: null, me: null, channels: [], posts: [], comments: {}, members: [], events: [],

    load: async () => {
      if (get().status === "loading") return;
      set({ status: "loading", error: null });
      try {
        const d = await api<Bootstrap>("/bootstrap");
        set({ status: "ready", me: d.me, channels: d.channels, posts: d.posts, comments: groupComments(d.comments), members: d.members, events: d.events });
      } catch (e) {
        set({ status: "error", error: e instanceof ApiError && e.status === 401 ? "err.telegram" : msg(e) });
      }
    },

    updateMe: async (patch) => {
      const me = await api<Me>("/me", { method: "PATCH", json: patch });
      set({ me });
    },
    deleteAccount: async () => { await api("/me", { method: "DELETE" }); },

    addPost: async (input) => {
      const post = await api<Post>("/posts", { method: "POST", json: input });
      set((s) => ({ posts: [post, ...s.posts] }));
      return post;
    },
    editPost: async (id, input) => {
      const post = await api<Post>(`/posts/${id}`, { method: "PATCH", json: input });
      patchPost(id, () => post);
    },
    removePost: async (id) => {
      await api(`/posts/${id}`, { method: "DELETE" });
      set((s) => ({ posts: s.posts.filter((p) => p.id !== id) }));
    },

    addComment: async (postId, body) => {
      const c = await api<Comment>(`/posts/${postId}/comments`, { method: "POST", json: { body } });
      set((s) => ({ comments: { ...s.comments, [postId]: [...(s.comments[postId] ?? []), c] } }));
      patchPost(postId, (p) => ({ ...p, commentCount: p.commentCount + 1 }));
    },
    editComment: async (id, body) => {
      const c = await api<Comment>(`/comments/${id}`, { method: "PATCH", json: { body } });
      set((s) => ({ comments: { ...s.comments, [c.postId]: (s.comments[c.postId] ?? []).map((x) => (x.id === id ? c : x)) } }));
    },
    removeComment: async (id) => {
      const found = Object.values(get().comments).flat().find((c) => c.id === id);
      await api(`/comments/${id}`, { method: "DELETE" });
      if (!found) return;
      set((s) => ({ comments: { ...s.comments, [found.postId]: s.comments[found.postId].filter((x) => x.id !== id) } }));
      patchPost(found.postId, (p) => ({ ...p, commentCount: Math.max(0, p.commentCount - 1) }));
    },

    toggleLike: (id) => {
      const p = get().posts.find((x) => x.id === id); if (!p) return;
      const flip = (liked: boolean) => patchPost(id, (x) => ({ ...x, liked, likes: x.likes + (liked ? 1 : -1) }));
      optimistic(() => flip(!p.liked), () => api(`/posts/${id}/like`, { method: p.liked ? "DELETE" : "PUT" }), () => flip(p.liked));
    },
    toggleSave: (id) => {
      const p = get().posts.find((x) => x.id === id); if (!p) return;
      const setSaved = (saved: boolean) => patchPost(id, (x) => ({ ...x, saved }));
      optimistic(() => setSaved(!p.saved), () => api(`/posts/${id}/save`, { method: p.saved ? "DELETE" : "PUT" }), () => setSaved(p.saved));
    },
    toggleJoin: (id) => {
      const c = get().channels.find((x) => x.id === id); if (!c) return;
      const apply = (joined: boolean) => set((s) => ({ channels: s.channels.map((x) => (x.id === id ? { ...x, joined, members: x.members + (joined ? 1 : -1) } : x)) }));
      optimistic(() => apply(!c.joined), () => api(`/channels/${id}/join`, { method: c.joined ? "DELETE" : "PUT" }), () => apply(c.joined));
    },
    toggleFollow: (id) => {
      const m = get().members.find((x) => x.id === id); if (!m) return;
      const apply = (following: boolean) => set((s) => ({ members: s.members.map((x) => (x.id === id ? { ...x, following } : x)) }));
      optimistic(() => apply(!m.following), () => api(`/members/${id}/follow`, { method: m.following ? "DELETE" : "PUT" }), () => apply(m.following));
    },
    toggleRsvp: (id) => {
      const e = get().events.find((x) => x.id === id); if (!e) return;
      const apply = (rsvp: boolean) => set((s) => ({ events: s.events.map((x) => (x.id === id ? { ...x, rsvp, going: x.going + (rsvp ? 1 : -1) } : x)) }));
      optimistic(() => apply(!e.rsvp), () => api(`/events/${id}/rsvp`, { method: e.rsvp ? "DELETE" : "PUT" }), () => apply(e.rsvp));
    },
  };
});
