"use client";
import { create } from "zustand";

/** Cross-page UI state: global composer, post sheet, channel sheets and the command palette (opened from anywhere). */
type UiState = {
  composerOpen: boolean;
  composerChannel: string | null;
  openComposer: (channelId?: string) => void;
  closeComposer: () => void;
  postId: string | null;
  openPost: (id: string | null) => void;
  channelSheetId: string | null;
  openChannel: (id: string | null) => void;
  /** "new" = create form, a channel id = edit form, null = closed */
  channelEditor: string | null;
  setChannelEditor: (v: string | null) => void;
  /** content being reported (global report sheet) */
  report: { type: "post" | "comment" | "user"; id: string } | null;
  openReport: (r: UiState["report"]) => void;
  /** ⌘K command palette */
  paletteOpen: boolean;
  setPalette: (open: boolean) => void;
};

export const useUi = create<UiState>()((set) => ({
  composerOpen: false, composerChannel: null,
  openComposer: (channelId) => set({ composerOpen: true, composerChannel: channelId ?? null }),
  closeComposer: () => set({ composerOpen: false }),
  postId: null, openPost: (id) => set({ postId: id }),
  channelSheetId: null, openChannel: (id) => set({ channelSheetId: id }),
  channelEditor: null, setChannelEditor: (v) => set({ channelEditor: v }),
  paletteOpen: false, setPalette: (open) => set({ paletteOpen: open }),
  report: null, openReport: (report) => set({ report }),
}));
