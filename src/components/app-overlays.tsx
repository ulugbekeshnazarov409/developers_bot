"use client";
import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useSettingsButton } from "@/hooks/use-telegram-extras";
import { useTelegram } from "@/components/telegram-provider";
import { getTg } from "@/lib/telegram";
import { api } from "@/lib/api";
import { routeStartParam } from "@/lib/deep-link";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { ChannelEditorSheet } from "@/components/community/channel-editor-sheet";
import { PrefsSync } from "@/components/settings/prefs-sync";
import { ChannelSheet } from "@/components/community/channel-sheet";
import { CommandPalette } from "@/components/shell/command-palette";
import { StoryViewer } from "@/components/stories/story-viewer";
import { ReportSheet } from "@/components/moderation/report-sheet";

const PostSheet = dynamic(() => import("@/components/community/post-sheet").then((m) => m.PostSheet), { ssr: false });
const GlobalComposer = dynamic(() => import("@/components/community/composer-sheet").then((m) => m.GlobalComposer), { ssr: false });

/** App-wide sheets + Telegram wiring (Settings button, deep links, bot permission). Mounted once in the (app) layout. */
export function AppOverlays() {
  const router = useRouter();
  const { tg, inTelegram } = useTelegram();
  const postId = useUi((s) => s.postId);
  const openPost = useUi((s) => s.openPost);
  const ready = useCommunity((s) => s.status === "ready");
  const composerOpen = useUi((s) => s.composerOpen);
  // Heavy sheets (editor, markdown renderer) are mounted — and their chunks fetched — only after first use.
  const [postMounted, setPostMounted] = useState(false);
  const [composerMounted, setComposerMounted] = useState(false);
  if (postId && !postMounted) setPostMounted(true);
  if (composerOpen && !composerMounted) setComposerMounted(true);

  const toProfile = useCallback(() => router.push("/profile"), [router]);
  useSettingsButton(toProfile); // Telegram's ⋯ menu → "Settings"

  // Deep links: t.me/<bot>?startapp=post_<id> | channel_<id> | dev_<id>
  useEffect(() => {
    if (!ready) return;
    const sp = getTg()?.initDataUnsafe.start_param;
    if (sp) routeStartParam(sp, router.push);
  }, [ready, router]);

  // Ask once for permission to message the user through the bot (powers push-style notifications).
  // When it's granted (Telegram answers instantly without a prompt if it already was) the server
  // un-parks the chat so notifications resume. v2: re-ask once for members muted by the old 403 bug.
  useEffect(() => {
    if (!ready || !inTelegram || !tg?.requestWriteAccess) return;
    try { if (localStorage.getItem("devbot-write-access-v2")) return; localStorage.setItem("devbot-write-access-v2", "1"); } catch { return; }
    const id = setTimeout(() => tg.requestWriteAccess?.((granted) => { if (granted) void api("/me/bot-access", { method: "POST" }).catch(() => null); }), 2500);
    return () => clearTimeout(id);
  }, [ready, inTelegram, tg]);

  return (
    <>
      {postMounted && <PostSheet postId={postId} onClose={() => openPost(null)} />}
      {composerMounted && <GlobalComposer />}
      <ChannelSheet />
      <StoryViewer />
      <ReportSheet />
      <ChannelEditorSheet />
      <PrefsSync />
      <CommandPalette />
    </>
  );
}
