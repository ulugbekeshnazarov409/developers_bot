"use client";
import { useState } from "react";
import { AppBar } from "@/components/app-bar";
import { UnderlineTabs } from "@/components/kit/tabs";
import { useT } from "@/i18n";
import { PostList } from "./post-list";

type Tab = "discussion" | "question" | "unsolved";

/** Conversation-focused feed: open discussions, questions, and questions still waiting for a solution. */
export function DiscussionsView() {
  const { t } = useT();
  const [tab, setTab] = useState<Tab>("discussion");
  return (
    <>
      <AppBar title={t("nav.discussions")} />
      <UnderlineTabs layoutId="disc-tabs" value={tab} onChange={(v) => setTab(v as Tab)} items={[
        { id: "discussion", label: t("feed.discussions") }, { id: "question", label: t("feed.questions") }, { id: "unsolved", label: t("solution.unsolved") },
      ]} />
      <div className="mx-auto flex min-h-0 w-full max-w-[var(--feed-w)] flex-1 flex-col">
        <PostList key={tab} feed={tab === "unsolved" ? "question" : tab} filter={tab === "unsolved" ? (p) => !p.solvedCommentId : undefined} empty={t("feed.emptyFeed")} />
      </div>
    </>
  );
}
