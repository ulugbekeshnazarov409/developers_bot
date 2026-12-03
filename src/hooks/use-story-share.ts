"use client";
import { useCallback } from "react";
import { toast } from "sonner";
import { useT } from "@/i18n";
import { haptic } from "@/lib/haptics";
import { sharePostToStory } from "@/lib/share";
import { useCommunity } from "@/store/community-store";

/** "Share to story" for a post: opens Telegram's story editor with the rendered post card. */
export function useStoryShare() {
  const { t, lang } = useT();
  const premium = useCommunity((s) => !!s.me?.isPremium);
  return useCallback((id: string, title: string) => {
    haptic.impact("light");
    if (!sharePostToStory(id, title, lang, premium)) toast(t("share.storyUnsupported"));
  }, [t, lang, premium]);
}
