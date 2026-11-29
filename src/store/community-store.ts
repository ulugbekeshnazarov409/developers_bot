"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { COMMENTS, ME, POSTS, type Comment, type Post } from "@/lib/community-data";

const uid = () => Math.random().toString(36).slice(2, 10);
const flip = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

type State = {
  posts: Post[];
  comments: Record<string, Comment[]>;
  liked: string[];
  saved: string[];
  joined: string[];
  following: string[];
  rsvp: string[];
  addPost: (p: Pick<Post, "channelId" | "title" | "body" | "tags">) => string;
  addComment: (postId: string, body: string) => void;
  toggleLike: (id: string) => void;
  toggleSave: (id: string) => void;
  toggleJoin: (id: string) => void;
  toggleFollow: (id: string) => void;
  toggleRsvp: (id: string) => void;
};

/**
 * Client-side community store (localStorage). All reads/writes go through these actions,
 * so swapping in a real API (Postgres + route handlers) only touches this file.
 */
export const useCommunity = create<State>()(
  persist(
    (set) => ({
      posts: POSTS,
      comments: COMMENTS,
      liked: [],
      saved: [],
      joined: ["general", "qa"],
      following: [],
      rsvp: [],
      addPost: (p) => {
        const id = uid();
        set((s) => ({ posts: [{ ...p, id, authorId: ME, createdAt: Date.now(), likes: 0 }, ...s.posts] }));
        return id;
      },
      addComment: (postId, body) =>
        set((s) => ({
          comments: { ...s.comments, [postId]: [...(s.comments[postId] ?? []), { id: uid(), authorId: ME, body, createdAt: Date.now() }] },
        })),
      toggleLike: (id) => set((s) => ({ liked: flip(s.liked, id) })),
      toggleSave: (id) => set((s) => ({ saved: flip(s.saved, id) })),
      toggleJoin: (id) => set((s) => ({ joined: flip(s.joined, id) })),
      toggleFollow: (id) => set((s) => ({ following: flip(s.following, id) })),
      toggleRsvp: (id) => set((s) => ({ rsvp: flip(s.rsvp, id) })),
    }),
    { name: "devbot-community", version: 1 },
  ),
);
