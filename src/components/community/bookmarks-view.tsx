"use client";
import { AppBar } from "@/components/app-bar";
import { useT } from "@/i18n";
import { useCommunity } from "@/store/community-store";
import { PostList } from "./post-list";

/** Saved posts. Un-saving removes a row immediately (the list is filtered by the live `saved` flag). */
export function BookmarksView() {
  const { t } = useT();
  const count = useCommunity((s) => s.posts.filter((p) => p.saved).length);
  return (
    <>
      <AppBar title={<>{t("bm.title")} <span className="t-meta font-normal">{count}</span></>} />
      <div className="mx-auto flex min-h-0 w-full max-w-[var(--feed-w)] flex-1 flex-col">
        <PostList feed="saved" filter={(p) => p.saved} empty={t("bm.empty")} />
      </div>
    </>
  );
}
