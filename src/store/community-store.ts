"use client";
import { create } from "zustand";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { tNow } from "@/i18n";
import type { AppNotification, Bootstrap, Channel, Comment, CommunityEvent, Explore, FeedKey, Me, Member, Post, PostKind } from "@/lib/types";

export type PostInput = { channelId: string; title: string; body: string; tags: string[]; kind: PostKind; mediaIds?: string[] };
export type FeedState = { ids: string[]; next: string | null; status: "loading" | "ready" | "error"; loadingMore: boolean; /** ids from a background refresh that are not shown yet */ fresh?: string[] };

type State = {
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  me: Me | null;
  channels: Channel[];
  posts: Post[];
  comments: Record<string, Comment[]>;
  members: Member[];
  events: CommunityEvent[];
  feeds: Record<string, FeedState | undefined>;
  explore: Explore | null;
  loadExplore: (force?: boolean) => Promise<void>;
  commentsStatus: Record<string, "loading" | "ready">;
  notifications: AppNotification[];
  notificationsLoaded: boolean;
  unread: number;
  /** Claude is configured on the server (else AI features fall back to the labelled demo / hide) */
  aiLive: boolean;

  loadFeed: (key: FeedKey | string, force?: boolean) => Promise<void>;
  loadMoreFeed: (key: FeedKey | string) => Promise<void>;
  /** Background revalidation: refreshes counters of loaded posts and queues unseen ones in `fresh` (no skeleton, no scroll jump). */
  refreshFeed: (key: FeedKey | string) => Promise<void>;
  /** Moves queued fresh posts to the top of the feed. */
  showFresh: (key: FeedKey | string) => void;
  upsertPosts: (items: Post[]) => void;
  loadComments: (postId: string) => Promise<void>;
  loadNotifications: () => Promise<void>;
  refreshUnread: () => Promise<void>;
  /** realtime: merges comments pushed by /api/live (dedup by id) and bumps the post's counter */
  ingestComments: (postId: string, items: Comment[]) => void;
  /** realtime: bumps when someone publishes a post, so the visible feed revalidates */
  feedPing: number;
  setUnread: (n: number) => void;
  markAllRead: () => void;
  solve: (postId: string, commentId: string | null) => void;
  load: () => Promise<void>;
  updateMe: (patch: Partial<Pick<Me, "name" | "bio" | "city" | "stack" | "role" | "level" | "notifyBot" | "openToWork" | "preferences">>) => Promise<void>;
  deleteAccount: () => Promise<void>;
  createChannel: (input: { name: string; description: string; emoji?: string }) => Promise<Channel>;
  updateChannel: (id: string, input: { name?: string; description?: string; emoji?: string }) => Promise<void>;
  deleteChannel: (id: string) => Promise<void>;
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
  createEvent: (input: EventInput) => Promise<CommunityEvent>;
  updateEvent: (id: string, input: Partial<EventInput>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
};

export type EventInput = { title: string; place: string; date: number; kind: CommunityEvent["kind"]; description: string };
const byDate = (a: CommunityEvent, b: CommunityEvent) => a.date - b.date;

/** A new post goes to the top of "latest" and its kind feed; personalised feeds are refetched on next view. */
const invalidate = (feeds: State["feeds"], post: Post): State["feeds"] => {
  const next = { ...feeds };
  for (const k of ["latest", post.kind, `channel:${post.channelId}`, `author:${post.author.id}`]) { const f = next[k]; if (f) next[k] = { ...f, ids: [post.id, ...f.ids] }; }
  delete next.foryou; delete next.following; delete next.trending; delete next.saved;
  return next;
};

/** Feed keys: a FeedKey, or `channel:<id>` / `author:<id>` / `saved` for scoped lists. */
const feedQuery = (key: string) => (key.startsWith("channel:") ? `channel=${key.slice(8)}` : key.startsWith("author:") ? `author=${key.slice(7)}` : key === "saved" ? "saved=true" : `feed=${key}`);

const msg = (e: unknown) => (e instanceof ApiError ? e.message : tNow("err.network"));

export const useCommunity = create<State>()((set, get) => {
  /** Optimistic update: apply now, send request, roll back (and toast) on failure. */
  const optimistic = (apply: () => void, request: () => Promise<unknown>, rollback: () => void) => {
    apply();
    request().catch((e) => { rollback(); toast.error(msg(e)); });
  };
  const patchPost = (id: string, fn: (p: Post) => Post) => set((s) => ({ posts: s.posts.map((p) => (p.id === id ? fn(p) : p)) }));

  return {
    status: "idle", error: null, me: null, channels: [], posts: [], comments: {}, members: [], events: [],
    feeds: {}, explore: null, commentsStatus: {}, notifications: [], notificationsLoaded: false, unread: 0, aiLive: false, feedPing: 0,

    load: async () => {
      if (get().status === "loading") return;
      set({ status: "loading", error: null });
      try {
        const d = await api<Bootstrap>("/bootstrap");
        set({ status: "ready", me: d.me, channels: d.channels, posts: d.posts, feeds: { latest: { ids: d.posts.map((p) => p.id), next: d.nextCursor, status: "ready", loadingMore: false } }, members: d.members, events: d.events, unread: d.unread, aiLive: !!d.ai, comments: {}, commentsStatus: {} });
      } catch (e) {
        set({ status: "error", error: e instanceof ApiError && e.status === 401 ? "err.telegram" : msg(e) });
      }
    },

    loadExplore: async (force) => {
      if (get().explore && !force) return;
      try { set({ explore: await api<Explore>("/explore") }); } catch { /* optional data */ }
    },

    upsertPosts: (items) => set((s) => {
      const byId = new Map(s.posts.map((p) => [p.id, p]));
      items.forEach((p) => byId.set(p.id, p));
      return { posts: [...byId.values()] };
    }),

    /** Loads (or refreshes) one feed. Results are normalised into `posts` and the feed keeps its id order. */
    loadFeed: async (key, force) => {
      const cur = get().feeds[key];
      if (cur && !force && cur.status !== "error") return;
      set((s) => ({ feeds: { ...s.feeds, [key]: { ids: cur?.ids ?? [], next: null, status: "loading", loadingMore: false } } }));
      try {
        const r = await api<{ items: Post[]; nextCursor: string | null }>(`/posts?${feedQuery(key)}&take=20`);
        get().upsertPosts(r.items);
        set((s) => ({ feeds: { ...s.feeds, [key]: { ids: r.items.map((p) => p.id), next: r.nextCursor, status: "ready", loadingMore: false } } }));
      } catch (e) {
        set((s) => ({ feeds: { ...s.feeds, [key]: { ids: cur?.ids ?? [], next: null, status: "error", loadingMore: false } } }));
        toast.error(msg(e));
      }
    },

    refreshFeed: async (key) => {
      const cur = get().feeds[key];
      if (!cur || cur.status !== "ready" || cur.loadingMore) return;
      try {
        const r = await api<{ items: Post[]; nextCursor: string | null }>(`/posts?${feedQuery(key)}&take=20`);
        get().upsertPosts(r.items);
        set((s) => {
          const f = s.feeds[key];
          if (!f || f.status !== "ready") return s;
          const known = new Set([...f.ids, ...(f.fresh ?? [])]);
          const fresh = [...(f.fresh ?? []), ...r.items.map((p) => p.id).filter((id) => !known.has(id))];
          return fresh.length === (f.fresh?.length ?? 0) ? s : { feeds: { ...s.feeds, [key]: { ...f, fresh } } };
        });
      } catch { /* silent: the next tick retries */ }
    },

    showFresh: (key) => set((s) => {
      const f = s.feeds[key];
      if (!f?.fresh?.length) return s;
      return { feeds: { ...s.feeds, [key]: { ...f, ids: [...f.fresh, ...f.ids.filter((id) => !f.fresh!.includes(id))], fresh: [] } } };
    }),

    loadMoreFeed: async (key) => {
      const cur = get().feeds[key];
      if (!cur?.next || cur.loadingMore) return;
      set((s) => ({ feeds: { ...s.feeds, [key]: { ...cur, loadingMore: true } } }));
      try {
        const r = await api<{ items: Post[]; nextCursor: string | null }>(`/posts?${feedQuery(key)}&take=20&cursor=${cur.next}`);
        get().upsertPosts(r.items);
        set((s) => {
          const f = s.feeds[key]!;
          return { feeds: { ...s.feeds, [key]: { ids: [...f.ids, ...r.items.map((p) => p.id).filter((id) => !f.ids.includes(id))], next: r.nextCursor, status: "ready", loadingMore: false } } };
        });
      } catch (e) { set((s) => ({ feeds: { ...s.feeds, [key]: { ...s.feeds[key]!, loadingMore: false } } })); toast.error(msg(e)); }
    },

    /**
     * Stale-while-revalidate: cached comments render instantly, then the thread and the post's counters
     * are refreshed from the server every time a post is opened (other people may have interacted).
     */
    loadComments: async (postId) => {
      const cached = get().commentsStatus[postId] === "ready";
      if (!cached) set((s) => ({ commentsStatus: { ...s.commentsStatus, [postId]: "loading" } }));
      try {
        const [list, post] = await Promise.all([api<Comment[]>(`/posts/${postId}/comments`), api<Post>(`/posts/${postId}`)]);
        set((s) => ({
          comments: { ...s.comments, [postId]: list },
          commentsStatus: { ...s.commentsStatus, [postId]: "ready" },
          posts: s.posts.map((p) => (p.id === postId ? post : p)),
        }));
      } catch (e) {
        if (!cached) set((s) => { const rest = { ...s.commentsStatus }; delete rest[postId]; return { commentsStatus: rest }; });
        toast.error(msg(e));
      }
    },

    loadNotifications: async () => {
      const r = await api<{ items: AppNotification[]; unread: number }>("/notifications");
      set({ notifications: r.items, unread: r.unread, notificationsLoaded: true });
    },
    refreshUnread: async () => {
      try { const r = await api<{ unread: number }>("/notifications?count=1"); set({ unread: r.unread }); } catch { /* offline */ }
    },
    setUnread: (n) => { if (get().unread !== n) set({ unread: n }); },
    ingestComments: (postId, items) => {
      const cur = get().comments[postId];
      if (!cur) return; // thread not loaded — it will fetch fresh when opened
      const have = new Set(cur.map((c) => c.id));
      const add = items.filter((c) => !have.has(c.id));
      if (!add.length) return;
      set((s) => ({ comments: { ...s.comments, [postId]: [...(s.comments[postId] ?? []), ...add] } }));
      patchPost(postId, (p) => ({ ...p, commentCount: p.commentCount + add.length }));
    },
    markAllRead: () => {
      if (!get().unread) return;
      const prev = get().notifications;
      set((s) => ({ unread: 0, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
      api("/notifications/read", { method: "POST" }).catch(() => set({ notifications: prev }));
    },

    solve: (postId, commentId) => {
      const p = get().posts.find((x) => x.id === postId); if (!p) return;
      const prev = p.solvedCommentId;
      optimistic(() => patchPost(postId, (x) => ({ ...x, solvedCommentId: commentId })), () => api(`/posts/${postId}/solve`, { method: "PUT", json: { commentId } }), () => patchPost(postId, (x) => ({ ...x, solvedCommentId: prev })));
    },

    updateMe: async (patch) => {
      const me = await api<Me>("/me", { method: "PATCH", json: patch });
      set({ me });
    },
    deleteAccount: async () => { await api("/me", { method: "DELETE" }); },

    createEvent: async (input) => {
      const e = await api<CommunityEvent>("/events", { method: "POST", json: { ...input, date: new Date(input.date).toISOString() } });
      if (e.date >= Date.now()) set((s) => ({ events: [...s.events, e].sort(byDate) }));
      return e;
    },
    updateEvent: async (id, input) => {
      const e = await api<CommunityEvent>(`/events/${id}`, { method: "PATCH", json: { ...input, ...(input.date ? { date: new Date(input.date).toISOString() } : {}) } });
      set((s) => ({ events: s.events.map((x) => (x.id === id ? e : x)).sort(byDate) }));
    },
    deleteEvent: async (id) => {
      await api(`/events/${id}`, { method: "DELETE" });
      set((s) => ({ events: s.events.filter((x) => x.id !== id) }));
    },
    createChannel: async (input) => {
      const c = await api<Channel>("/channels", { method: "POST", json: input });
      set((s) => ({ channels: [...s.channels, c] }));
      return c;
    },
    updateChannel: async (id, input) => {
      const c = await api<Channel>(`/channels/${id}`, { method: "PATCH", json: input });
      set((s) => ({ channels: s.channels.map((x) => (x.id === id ? c : x)) }));
    },
    deleteChannel: async (id) => {
      await api(`/channels/${id}`, { method: "DELETE" });
      set((s) => ({ channels: s.channels.filter((x) => x.id !== id) }));
    },

    addPost: async (input) => {
      const post = await api<Post>("/posts", { method: "POST", json: input });
      set((s) => ({ posts: [post, ...s.posts], feeds: invalidate(s.feeds, post), channels: s.channels.map((c) => (c.id === post.channelId && !c.joined ? { ...c, joined: true, members: c.members + 1 } : c)) }));
      return post;
    },
    editPost: async (id, input) => {
      const post = await api<Post>(`/posts/${id}`, { method: "PATCH", json: input });
      patchPost(id, () => post);
    },
    removePost: async (id) => {
      await api(`/posts/${id}`, { method: "DELETE" });
      set((s) => ({ posts: s.posts.filter((p) => p.id !== id), feeds: Object.fromEntries(Object.entries(s.feeds).map(([k, f]) => [k, f && { ...f, ids: f.ids.filter((x) => x !== id) }])) }));
    },

    addComment: async (postId, body) => {
      const c = await api<Comment>(`/posts/${postId}/comments`, { method: "POST", json: { body } });
      if ((get().comments[postId] ?? []).some((x) => x.id === c.id)) return; // the live stream got here first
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
