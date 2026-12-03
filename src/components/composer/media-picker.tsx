"use client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Check, Image as ImageIcon, Mic, Paperclip, Plus, Trash2, Video, X } from "@/components/icons";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { EmptyState } from "@/components/kit/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/i18n";
import { api } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import { openBot } from "@/lib/share";
import { errorText } from "@/lib/error-text";
import { UploadError, uploadMedia } from "@/lib/upload";
import { cn } from "@/lib/utils";
import type { PostMedia } from "@/lib/types";

export const MAX_ATTACH = 4;

function Thumb({ m, className }: { m: PostMedia; className?: string }) {
  if (m.kind === "photo") {
    // eslint-disable-next-line @next/next/no-img-element -- signed same-origin stream
    return <img src={m.url} alt="" loading="lazy" className={cn("size-full object-cover", className)} />;
  }
  const Icon = m.kind === "voice" ? Mic : Video;
  return <span className={cn("grid size-full place-items-center bg-muted text-muted-foreground", className)}><Icon className="size-5" /></span>;
}

/** Media row of the composer: media you sent to the bot waits in a tray; pick up to four to attach. */
export function MediaPicker({ value, onChange }: { value: PostMedia[]; onChange: (v: PostMedia[]) => void }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [tray, setTray] = useState<PostMedia[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    let live = true;
    api<PostMedia[]>("/media").then((r) => { if (live) { setTray(r); setFailed(false); } }).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [open]);

  // Gallery pick: upload, then select it right away (respecting the 4-item cap).
  const upload = async (files: FileList | null) => {
    const list = Array.from(files ?? []).slice(0, MAX_ATTACH - value.length);
    if (!list.length) return;
    setBusy(true);
    const added: PostMedia[] = [];
    for (const f of list) {
      try { added.push(await uploadMedia(f)); }
      catch (e) { haptic.notify("error"); toast.error(e instanceof UploadError ? t(e.code === "size" ? "story.tooBig" : "story.badType") : errorText(e)); }
    }
    if (added.length) { haptic.notify("success"); setTray((tr) => [...added, ...(tr ?? []).filter((x) => !added.some((a) => a.id === x.id))]); onChange([...value, ...added].slice(0, MAX_ATTACH)); }
    setBusy(false);
    if (input.current) input.current.value = "";
  };

  const discard = async (m: PostMedia) => {
    try {
      await api(`/media/${m.id}`, { method: "DELETE" });
      haptic.notify("warning");
      setTray((tr) => tr?.filter((x) => x.id !== m.id) ?? null);
      onChange(value.filter((x) => x.id !== m.id));
    } catch (e) { toast.error(errorText(e)); }
  };

  const selected = new Set(value.map((m) => m.id));
  const toggle = (m: PostMedia) => {
    haptic.selection();
    if (selected.has(m.id)) return onChange(value.filter((x) => x.id !== m.id));
    if (value.length >= MAX_ATTACH) { haptic.notify("warning"); toast.warning(t("media.max", { n: MAX_ATTACH })); return; }
    onChange([...value, m]);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {value.map((m) => (
          <span key={m.id} className="group relative size-12 overflow-hidden rounded-lg border border-border">
            <Thumb m={m} />
            <button type="button" aria-label={t("media.remove")} onClick={() => onChange(value.filter((x) => x.id !== m.id))}
              className="absolute right-0.5 top-0.5 grid size-4 place-items-center rounded-full bg-background/90 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"><X className="size-3" /></button>
          </span>
        ))}
        {value.length < MAX_ATTACH && (
          <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => { haptic.selection(); setOpen(true); }}>
            {value.length ? <Plus className="size-4" /> : <Paperclip className="size-4" />}{t("media.add")}
          </Button>
        )}
      </div>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent>
          <div className="space-y-3 px-4 pb-4 pt-1">
            <DrawerTitle className="t-display">{t("media.title")}</DrawerTitle>
            <input ref={input} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => upload(e.target.files)} />
            <Button type="button" variant="secondary" className="h-11 w-full gap-2 rounded-full" disabled={busy || value.length >= MAX_ATTACH} onClick={() => { haptic.selection(); input.current?.click(); }}>
              <ImageIcon className="size-4" />{busy ? t("media.uploading") : t("media.gallery")}
            </Button>
            <p className="text-[length:calc(0.875rem*var(--fs-scale))] text-text-2">{t("media.hint")}</p>
            {failed ? <p className="text-sm text-muted-foreground">{t("err.load")}</p>
              : !tray ? <div className="grid grid-cols-3 gap-2">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-square rounded-lg" />)}</div>
              : tray.length === 0 ? <EmptyState icon={<ImageIcon />} title={t("media.empty")} description={t("media.emptyHint")} action={<Button size="sm" onClick={() => openBot()}>{t("media.openBot")}</Button>} />
              : (
                <ul className="grid grid-cols-3 gap-2">
                  {tray.map((m) => (
                    <li key={m.id} className="relative">
                      <button type="button" onClick={() => toggle(m)} aria-pressed={selected.has(m.id)}
                        className={cn("relative aspect-square w-full overflow-hidden rounded-lg border outline-none focus-visible:ring-2 focus-visible:ring-ring", selected.has(m.id) ? "border-primary ring-2 ring-primary" : "border-border")}>
                        <Thumb m={m} />
                        {selected.has(m.id) && <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-3" /></span>}
                      </button>
                      <button type="button" aria-label={t("media.delete")} onClick={() => discard(m)}
                        className="absolute bottom-1 right-1 grid size-7 place-items-center rounded-full bg-background/90 text-destructive shadow outline-none focus-visible:ring-2 focus-visible:ring-ring"><Trash2 className="size-3.5" /></button>
                    </li>
                  ))}
                </ul>
              )}
            <Button className="h-11 w-full" onClick={() => setOpen(false)}>{t("media.done")}{value.length ? ` · ${value.length}` : ""}</Button>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
