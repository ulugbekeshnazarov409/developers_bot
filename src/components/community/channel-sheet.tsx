"use client";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Crown, Link2, LogOut, MessageSquare, Pencil, Share2, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { useConfirm } from "@/components/confirm-provider";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { tNow, useChannelText, useT } from "@/i18n";
import { ApiError } from "@/lib/api";
import { gradientCss } from "@/lib/channel-theme";
import { haptic } from "@/lib/haptics";
import { channelLink, shareChannel } from "@/lib/share";
import { useCommunity } from "@/store/community-store";
import { useUi } from "@/store/ui-store";
import { ChannelIcon } from "./channel-icon";

/** Channel detail: join / leave, open its posts, share, and owner tools (edit / delete). */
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
    const ok = await confirm({ title: t("chx.deleteTitle"), description: t("chx.deleteDesc"), confirmLabel: t("common.delete") });
    if (!ok) return;
    try { await deleteChannel(channel.id); haptic.notify("warning"); openChannel(null); }
    catch (e) { toast.error(e instanceof ApiError && e.status === 409 ? t("chx.deleteDesc") : tNow("err.network")); }
  };

  return (
    <Drawer open={!!id} onOpenChange={(o) => !o && openChannel(null)}>
      <DrawerContent>
        {channel && (
          <div className="px-4 pb-4 pt-1">
            <div className="relative overflow-hidden rounded-3xl p-5 text-white" style={{ background: gradientCss(channel.id, 140) }}>
              <span aria-hidden className="absolute -right-8 -top-8 size-36 rounded-full bg-white/25 blur-2xl" />
              <motion.span initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 380, damping: 16 }} className="relative grid size-14 place-items-center rounded-2xl bg-white/25 backdrop-blur">
                <ChannelIcon id={channel.id} className="size-7 text-white" />
              </motion.span>
              <DrawerTitle className="relative mt-3 text-[24px] font-bold leading-tight tracking-tight">{chText.name(channel.id, channel.name)}</DrawerTitle>
              <p className="relative mt-1 text-[14.5px] leading-snug text-white/90">{chText.desc(channel.id, channel.description) || "—"}</p>
              <div className="relative mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-medium text-white/90">
                <span className="flex items-center gap-1"><Users className="size-3.5" /> {t("ch.members", { n: channel.members })}</span>
                <span className="flex items-center gap-1"><MessageSquare className="size-3.5" /> {t("chx.posts", { n: channel.posts })}</span>
                <span className="flex items-center gap-1"><Crown className="size-3.5" /> {channel.owner ? t("chx.owner", { name: channel.owner.name }) : t("chx.official")}</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Button size="lg" variant={channel.joined ? "secondary" : "default"} onClick={() => toggleJoin(channel.id)}>
                {channel.joined ? <><LogOut /> {t("chx.leave")}</> : t("ch.join")}
              </Button>
              <Button size="lg" variant="secondary" onClick={() => { openChannel(null); router.push(`/feed?channel=${channel.id}`); }}>
                <MessageSquare /> {t("chx.viewPosts")}
              </Button>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <Button variant="outline" onClick={() => shareChannel(channel.id, channel.name)}><Share2 /> {t("chx.share")}</Button>
              <Button variant="outline" onClick={() => { navigator.clipboard?.writeText(channelLink(channel.id)); toast.success(t("ed.copied")); }}><Link2 /> {t("post.copyLink")}</Button>
            </div>
            {canManage && (
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <Button variant="outline" onClick={() => { openChannel(null); setChannelEditor(channel.id); }}><Pencil /> {t("post.edit")}</Button>
                <Button variant="destructive" onClick={del}><Trash2 /> {t("post.delete")}</Button>
              </div>
            )}
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
