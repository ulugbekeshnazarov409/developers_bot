"use client";
import { EmptyState } from "@/components/kit/empty-state";
import { Hash, MoreHorizontal, Pencil, Share2, Users } from "@/components/icons";
import { AppBar, BarButton } from "@/components/app-bar";
import { Button } from "@/components/ui/button";
import { DropdownMenu } from "@/components/kit/menu";
import { useChannelText, useT } from "@/i18n";
import { shareChannel } from "@/lib/share";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { ChannelTile } from "./channel-icon";
import { PostList } from "./post-list";

/** A channel's own page: header, join, and its posts. */
export function ChannelPage({ id }: { id: string }) {
  const { t } = useT();
  const chText = useChannelText();
  const channel = useCommunity((s) => s.channels.find((c) => c.id === id));
  const isAdmin = useCommunity((s) => s.me?.isAdmin);
  const toggleJoin = useCommunity((s) => s.toggleJoin);
  const { setChannelEditor, openComposer } = useUi.getState();
  if (!channel) return <><AppBar title={t("ch.title")} back /><EmptyState icon={<Hash />} description={t("chx.empty")} /></>;
  const canManage = channel.mine || !!isAdmin;

  return (
    <>
      <AppBar
        title={chText.name(channel.id, channel.name)} back parent={{ label: t("nav.channels"), href: "/channels" }}
        actions={
          <>
            <BarButton label={t("chx.share")} onClick={() => shareChannel(channel.id, channel.name)}><Share2 className="size-[18px]" /></BarButton>
            {canManage && <DropdownMenu trigger={<button type="button" aria-label={t("post.menu")} className="grid size-9 place-items-center rounded-md text-text-2 hover:bg-secondary"><MoreHorizontal className="size-[18px]" /></button>} items={[{ label: t("chx.edit"), icon: <Pencil className="size-4" />, onSelect: () => setChannelEditor(channel.id) }]} />}
          </>
        }
      />
      <div className="mx-auto flex min-h-0 w-full max-w-[var(--feed-w)] flex-1 flex-col">
        <div className="hairline-b flex items-start gap-3 px-4 py-4">
          <ChannelTile id={channel.id} className="size-12" iconClass="size-6" />
          <div className="min-w-0 flex-1">
            <p className="text-[length:calc(0.875rem*var(--fs-scale))] text-text-2">{chText.desc(channel.id, channel.description) || "—"}</p>
            <p className="t-meta mt-1.5 flex flex-wrap items-center gap-x-3"><span className="inline-flex items-center gap-1"><Users className="size-3.5" />{t("ch.members", { n: channel.members })}</span><span>{t("chx.posts", { n: channel.posts })}</span><span>{channel.owner ? t("chx.owner", { name: channel.owner.name }) : t("chx.official")}</span></p>
          </div>
          <div className="flex shrink-0 flex-col gap-2">
            <Button size="sm" variant={channel.joined ? "secondary" : "default"} onClick={() => toggleJoin(channel.id)}>{channel.joined ? t("ch.joined") : t("ch.join")}</Button>
            <Button size="sm" variant="outline" onClick={() => openComposer(channel.id)}>{t("nav.create")}</Button>
          </div>
        </div>
        <PostList key={id} feed={`channel:${id}`} empty={t("feed.emptyFeed")} />
      </div>
    </>
  );
}
