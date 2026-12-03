"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Eye, Pencil, Trash2, X } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { useConfirm } from "@/components/confirm-provider";
import { useT } from "@/i18n";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import { timeAgo } from "@/lib/time";
import { useStories } from "@/store/story-store";
import { toast } from "sonner";

const PHOTO_MS = 5000;

/** Full-screen viewer: segmented progress, tap right/left to skip, hold to pause, Esc to close. */
export function StoryViewer() {
  const groups = useStories((s) => s.groups);
  const viewing = useStories((s) => s.viewing);
  const group = viewing != null ? groups?.[viewing] : undefined;
  return <AnimatePresence>{group && viewing != null && <Player key={viewing} viewing={viewing} />}</AnimatePresence>;
}

function Player({ viewing }: { viewing: number }) {
  const { t } = useT();
  const confirm = useConfirm();
  const { groups, open, markSeen, remove, editCaption } = useStories();
  const [editing, setEditing] = useState<string | null>(null);
  const group = groups?.[viewing];
  const [idx, setIdx] = useState(() => Math.max(0, group?.stories.findIndex((s) => !s.viewed) ?? 0));
  const [paused, setPaused] = useState(false);
  const [pct, setPct] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const story = group?.stories[idx];

  const close = useCallback(() => open(null), [open]);
  const next = useCallback(() => {
    if (!group) return;
    if (idx < group.stories.length - 1) { setIdx(idx + 1); setPct(0); return; }
    const nxt = viewing + 1;
    if (groups && nxt < groups.length) open(nxt); else close();
  }, [group, groups, idx, viewing, open, close]);
  const prev = useCallback(() => { if (idx > 0) { setIdx(idx - 1); setPct(0); } else setPct(0); }, [idx]);

  const sid = story?.id;
  useEffect(() => { if (sid) markSeen(sid); }, [sid, markSeen]);

  // Photo timer (videos report their own progress).
  const isVideo = story?.media.kind !== "photo";
  useEffect(() => {
    if (!story || isVideo || paused) return;
    let raf = 0, last = performance.now(), acc = pct * PHOTO_MS / 100;
    const tick = (now: number) => {
      acc += now - last; last = now;
      if (acc >= PHOTO_MS) { next(); return; }
      setPct((acc / PHOTO_MS) * 100);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart per story / pause toggle only
  }, [sid, isVideo, paused]);

  useEffect(() => { const v = video.current; if (!v) return; if (paused) v.pause(); else void v.play().catch(() => null); }, [paused, sid]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") next(); else if (e.key === "ArrowLeft") prev(); };
    window.addEventListener("keydown", key);
    const prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = prevOverflow; };
  }, [viewing, close, next, prev]);

  const saveCaption = async () => {
    if (!story || editing == null) return;
    try { await editCaption(story.id, editing); haptic.notify("success"); setEditing(null); setPaused(false); }
    catch (e) { toast.error(errorText(e)); }
  };

  const askDelete = async () => {
    if (!story) return;
    setPaused(true);
    const ok = await confirm({ title: t("story.delete.title"), description: t("story.delete.desc"), confirmLabel: t("common.delete") });
    if (!ok) return setPaused(false);
    try { await remove(story.id); haptic.notify("warning"); } catch (e) { toast.error(errorText(e)); setPaused(false); }
  };

  return (
    <>
      {group && story && (
        <motion.div
          key="story-viewer" role="dialog" aria-modal="true" aria-label={group.author.name}
          initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[70] flex justify-center bg-black text-white"
        >
          <motion.div className="relative h-full w-full max-w-[480px] select-none overflow-hidden md:my-4 md:h-[calc(100%-2rem)] md:rounded-3xl"
            drag={editing == null ? "y" : false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }} dragSnapToOrigin
            onDragStart={() => setPaused(true)} onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 600) close(); else setPaused(false); }}>
            {story.media.kind === "photo" ? (
              // eslint-disable-next-line @next/next/no-img-element -- signed same-origin stream
              <img key={story.id} src={story.media.url} alt={story.caption} className="absolute inset-0 size-full object-contain" draggable={false} />
            ) : (
              <video key={story.id} ref={video} src={story.media.url} autoPlay playsInline onEnded={next}
                onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration) setPct((v.currentTime / v.duration) * 100); }}
                className="absolute inset-0 size-full object-contain" />
            )}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent" />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/70 to-transparent" />

            {/* tap zones: left third = back, rest = forward; holding pauses */}
            <div className="absolute inset-0 flex" onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)} onPointerCancel={() => setPaused(false)}>
              <button type="button" aria-label={t("story.prev")} className="h-full w-1/3 outline-none" onClick={prev} />
              <button type="button" aria-label={t("story.next")} className="h-full flex-1 outline-none" onClick={next} />
            </div>

            <div className="pointer-events-none absolute inset-x-0 top-0 px-3 pt-[calc(0.75rem+var(--tg-safe-top,0px)+env(safe-area-inset-top,0px))]">
              <div className="flex gap-1" aria-hidden>
                {group.stories.map((s, i) => (
                  <span key={s.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
                    <span className="block h-full bg-white" style={{ width: `${i < idx ? 100 : i === idx ? pct : 0}%` }} />
                  </span>
                ))}
              </div>
              <div className="pointer-events-auto mt-3 flex items-center gap-2.5">
                <Avatar name={group.author.name} id={group.author.id} src={group.author.photoUrl ?? undefined} className="size-9" />
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-sm font-semibold">{group.mine ? t("story.yours") : group.author.name}</p>
                  <p className="text-xs text-white/70">{timeAgo(story.createdAt)}</p>
                </div>
                {group.mine && <button type="button" aria-label={t("story.editCaption")} onClick={() => { setPaused(true); setEditing(story.caption); }} className="grid size-9 place-items-center rounded-full outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white"><Pencil className="size-5" /></button>}
                {group.mine && <button type="button" aria-label={t("common.delete")} onClick={askDelete} className="grid size-9 place-items-center rounded-full outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white"><Trash2 className="size-5" /></button>}
                <button type="button" aria-label={t("common.close")} onClick={close} className="grid size-9 place-items-center rounded-full outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white"><X className="size-6" /></button>
              </div>
            </div>

            {editing != null && (
              <form className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-2 bg-black/80 px-3 pb-[calc(0.75rem+var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))] pt-3"
                onSubmit={(e) => { e.preventDefault(); void saveCaption(); }}>
                <input autoFocus value={editing} onChange={(e) => setEditing(e.target.value)} maxLength={200} aria-label={t("story.caption")} placeholder={t("story.captionPh")}
                  className="h-11 min-w-0 flex-1 rounded-full bg-white/15 px-4 text-[0.9375rem] text-white outline-none placeholder:text-white/50 focus-visible:ring-2 focus-visible:ring-white" />
                <button type="button" aria-label={t("common.cancel")} onClick={() => { setEditing(null); setPaused(false); }} className="grid size-11 place-items-center rounded-full hover:bg-white/15"><X className="size-5" /></button>
                <button type="submit" aria-label={t("post.save")} className="grid size-11 place-items-center rounded-full bg-white text-black"><Check className="size-5" /></button>
              </form>
            )}
            {editing == null && (story.caption || story.views != null) && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 space-y-2 px-4 pb-[calc(1.25rem+var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))]">
                {story.caption && <p className="text-[0.9375rem] leading-snug">{story.caption}</p>}
                {story.views != null && <p className="flex items-center gap-1.5 text-sm text-white/80"><Eye className="size-4" />{story.views}</p>}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </>
  );
}
