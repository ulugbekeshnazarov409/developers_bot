"use client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Plus } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import type { PostMedia } from "@/lib/types";
import { useT } from "@/i18n";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import { UploadError, uploadMedia } from "@/lib/upload";
import { cn } from "@/lib/utils";
import { useCommunity } from "@/store/community-store";
import { useStories } from "@/store/story-store";

function Ring({ seen, empty, children }: { seen: boolean; empty?: boolean; children: React.ReactNode }) {
  return (
    <span className={cn("grid size-[3.75rem] place-items-center rounded-full p-[2.5px]", empty ? "bg-transparent" : seen ? "bg-border" : "bg-gradient-to-tr from-primary via-primary/70 to-amber-400")}>
      <span className="grid size-full place-items-center rounded-full bg-background p-[2px]">{children}</span>
    </span>
  );
}

/** Instagram/Telegram-style strip above the feed tabs: your "add story" bubble first, then everyone with an active (24 h) story. */
export function StoriesRow({ className }: { className?: string }) {
  const { t } = useT();
  const me = useCommunity((s) => s.me);
  const { groups, load, open, publish } = useStories();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<PostMedia | null>(null);
  const [caption, setCaption] = useState("");
  const [sharing, setSharing] = useState(false);
  useEffect(() => { void load(); }, [load]);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      setCaption("");
      setDraft(await uploadMedia(file)); // review + caption before it goes live
    } catch (e) {
      haptic.notify("error");
      toast.error(e instanceof UploadError ? t(e.code === "size" ? "story.tooBig" : "story.badType") : errorText(e));
    } finally { setBusy(false); if (input.current) input.current.value = ""; }
  };

  const share = async () => {
    if (!draft) return;
    setSharing(true);
    try {
      await publish(draft, caption.trim());
      haptic.notify("success");
      toast.success(t("story.published"));
      setDraft(null);
    } catch (e) { haptic.notify("error"); toast.error(errorText(e)); }
    finally { setSharing(false); }
  };

  if (!me) return null;
  const mine = groups?.findIndex((g) => g.mine) ?? -1;
  const others = (groups ?? []).map((g, i) => ({ g, i })).filter((x) => !x.g.mine);

  return (
    <div className={cn("no-scrollbar flex gap-3.5 overflow-x-auto px-4 pb-1 pt-2", className)} role="list" aria-label={t("story.title")}>
      <input ref={input} type="file" accept="image/*,video/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      <div role="listitem" className="relative flex w-[3.75rem] shrink-0 flex-col items-center gap-1">
        <button type="button" disabled={busy} aria-label={mine >= 0 ? t("story.view") : t("story.add")}
          onClick={() => { haptic.selection(); if (mine >= 0) open(mine); else input.current?.click(); }}
          className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">
          <Ring seen={mine >= 0 ? groups![mine].seen : true} empty={mine < 0}><Avatar name={me.name} id={me.id} src={me.photoUrl ?? undefined} className="size-full" /></Ring>
        </button>
        <button type="button" disabled={busy} aria-label={t("story.add")} onClick={() => { haptic.selection(); input.current?.click(); }}
          className="absolute right-0 top-9 grid size-5 place-items-center rounded-full border-2 border-background bg-primary text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Plus className="size-3" />
        </button>
        <span className="w-full truncate text-center text-[11px] text-muted-foreground">{busy ? t("story.uploading") : t("story.yours")}</span>
      </div>
      {!groups && Array.from({ length: 4 }, (_, i) => <div key={i} className="flex w-[3.75rem] shrink-0 flex-col items-center gap-1"><Skeleton className="size-[3.75rem] rounded-full" /><Skeleton className="h-2.5 w-10" /></div>)}
      {others.map(({ g, i }) => (
        <div key={g.author.id} role="listitem" className="flex w-[3.75rem] shrink-0 flex-col items-center gap-1">
          <button type="button" aria-label={g.author.name} onClick={() => { haptic.selection(); open(i); }} className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Ring seen={g.seen}><Avatar name={g.author.name} id={g.author.id} src={g.author.photoUrl ?? undefined} className="size-full" /></Ring>
          </button>
          <span className={cn("w-full truncate text-center text-[11px]", g.seen ? "text-muted-foreground" : "font-medium text-foreground")}>{g.author.name.split(" ")[0]}</span>
        </div>
      ))}
      <Drawer open={!!draft} onOpenChange={(o) => !o && !sharing && setDraft(null)}>
        <DrawerContent>
          {draft && (
            <div className="space-y-4 px-4 pb-4 pt-2">
              <DrawerTitle className="t-display">{t("story.add")}</DrawerTitle>
              <div className="mx-auto aspect-[9/16] max-h-[52vh] overflow-hidden rounded-2xl bg-black">
                {draft.kind === "photo"
                  // eslint-disable-next-line @next/next/no-img-element -- signed same-origin stream
                  ? <img src={draft.url} alt="" className="size-full object-contain" />
                  : <video src={draft.url} autoPlay muted loop playsInline className="size-full object-contain" />}
              </div>
              <Input aria-label={t("story.caption")} placeholder={t("story.captionPh")} value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} />
              <Button size="lg" className="h-12 w-full rounded-full" disabled={sharing} onClick={share}>{sharing && <Spinner />}{t("story.publish")}</Button>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
