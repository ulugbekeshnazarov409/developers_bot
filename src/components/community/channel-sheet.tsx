"use client";
import { useRouter } from "next/navigation";
import { Crown, Link2, LogOut, MessageSquare, Pencil, Share2, Trash2, Users } from "@/components/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { useConfirm } from "@/components/confirm-provider";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { tNow, useChannelText, useT } from "@/i18n";
import { ApiError } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import { channelLink, shareChannel } from "@/lib/share";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { ChannelIcon } from "./channel-icon";

/** Quick channel view (from search / deep links): join, open the channel page, share, owner tools. */
export function ChannelSheet() {
  const { t } = useT();
  const chText = useChannelText();
  const router = useRouter();
  const confirm = useConfirm();
  const id = useUi((s) => s.channelSheetId);
  const { openChannel, setChannelEditor } = useUi.getState();
  const channel = useCommunity((s) => s.channels.find((c) => c.id === id));
  const isAdmin = useCommunity((s) => s.me?.isAdmin);
  const { toggleJoin, deleteChannel } = useCommunity();
  useBackButton(id ? () => openChannel(null) : null);

  const canManage = !!channel && (channel.mine || !!isAdmin);
  const del = async () => {
    if (!channel) return;
    if (!(await confirm({ title: t("chx.deleteTitle"), description: t("chx.deleteDesc"), confirmLabel: t("common.delete") }))) return;
    try { await deleteChannel(channel.id); haptic.notify("warning"); openChannel(null); }
    catch (e) { toast.error(e instanceof ApiError && e.status === 409 ? t("chx.deleteDesc") : tNow("err.network")); }
  };

  return (
    <Drawer open={!!id} onOpenChange={(o) => !o && openChannel(null)}>
      <DrawerContent>
        {channel && (
          <div className="space-y-4 px-4 pb-4 pt-1">
            <div className="flex items-start gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-md border border-border bg-secondary text-text-2"><ChannelIcon id={channel.id} className="size-6" /></span>
              <div className="min-w-0">
                <DrawerTitle className="t-display">{chText.name(channel.id, channel.name)}</DrawerTitle>
                <p className="mt-1 text-[length:calc(0.875rem*var(--fs-scale))] text-text-2">{chText.desc(channel.id, channel.description) || "—"}</p>
              </div>
            </div>
            <div className="t-meta flex flex-wrap gap-x-4 gap-y-1">
              <span className="flex items-center gap-1"><Users className="size-3.5" /> {t("ch.members", { n: channel.members })}</span>
              <span className="flex items-center gap-1"><MessageSquare className="size-3.5" /> {t("chx.posts", { n: channel.posts })}</span>
              <span className="flex items-center gap-1"><Crown className="size-3.5" /> {channel.owner ? t("chx.owner", { name: channel.owner.name }) : t("chx.official")}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button size="lg" variant={channel.joined ? "secondary" : "default"} onClick={() => toggleJoin(channel.id)}>{channel.joined ? <><LogOut /> {t("chx.leave")}</> : t("ch.join")}</Button>
              <Button size="lg" variant="secondary" onClick={() => { openChannel(null); router.push(`/channels/${channel.id}`); }}><MessageSquare /> {t("chx.viewPosts")}</Button>
              <Button variant="outline" onClick={() => shareChannel(channel.id, channel.name)}><Share2 /> {t("chx.share")}</Button>
              <Button variant="outline" onClick={() => { navigator.clipboard?.writeText(channelLink(channel.id)); toast.success(t("ed.copied")); }}><Link2 /> {t("post.copyLink")}</Button>
              {canManage && <Button variant="outline" onClick={() => { openChannel(null); setChannelEditor(channel.id); }}><Pencil /> {t("post.edit")}</Button>}
              {canManage && <Button variant="destructive" onClick={del}><Trash2 /> {t("post.delete")}</Button>}
            </div>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
