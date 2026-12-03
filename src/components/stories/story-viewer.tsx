"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { toast } from "sonner";
import { Check, ChevronUpIcon, Eye, Heart, HeartFill, Link2, MoreHorizontal, Pencil, Send, Star, StarFill, Trash2, Volume2, VolumeX, X } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { StoryRing } from "./story-ring";
import { storySound, storyVideo } from "./story-video";
import { useConfirm } from "@/components/confirm-provider";
import { Spinner } from "@/components/ui/spinner";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import { openExternal } from "@/lib/share";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { StoryGroup, StoryViewer as Viewer } from "@/lib/types";
import { useStories } from "@/store/story-store";

const PHOTO_MS = 5000;
const linkHost = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

/** Instagram's cube: the incoming author rotates in around the shared edge. */
const cube: Variants = {
  enter: (d: number) => ({ x: d > 0 ? "100%" : "-100%", rotateY: d > 0 ? 75 : -75, transformOrigin: d > 0 ? "left center" : "right center", opacity: 0.6 }),
  center: { x: 0, rotateY: 0, opacity: 1, transition: { type: "tween", ease: [0.32, 0.72, 0, 1], duration: 0.38 } },
  exit: (d: number) => ({ x: d > 0 ? "-100%" : "100%", rotateY: d > 0 ? -75 : 75, transformOrigin: d > 0 ? "right center" : "left center", opacity: 0.6, transition: { type: "tween", ease: [0.32, 0.72, 0, 1], duration: 0.38 } }),
};

/** Full-screen Instagram-style viewer: cube transition between authors, segmented progress, hold to pause (chrome hides),
 *  swipe ←/→ between authors, ↓ to close, ↑ for viewers on your own story; reply + ❤️ for others. */
export function StoryViewer() {
  const groups = useStories((s) => s.playlist ?? s.groups);
  const viewing = useStories((s) => s.viewing);
  const dir = useStories((s) => s.dir);
  const close = useCallback(() => useStories.getState().open(null), []);
  const group = viewing != null ? groups?.[viewing] : undefined;
  const openNow = !!group;
  useBackButton(openNow ? close : null);

  useEffect(() => {
    if (!openNow) return;
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [openNow]);

  return (
    <AnimatePresence>
      {openNow && (
        <motion.div key="story-shell" role="dialog" aria-modal="true" aria-label={group.author.name}
          initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] flex justify-center overflow-hidden bg-black text-white [perspective:1200px]">
          <div className="relative h-full w-full max-w-[480px] md:my-4 md:h-[calc(100%-2rem)]">
            <AnimatePresence initial={false} custom={dir}>
              <motion.div key={viewing} custom={dir} variants={cube} initial="enter" animate="center" exit="exit"
                className="absolute inset-0 [backface-visibility:hidden] [transform-style:preserve-3d]">
                <Player viewing={viewing!} group={group} onClose={close} />
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Player({ viewing, group, onClose }: { viewing: number; group: StoryGroup; onClose: () => void }) {
  const { t } = useT();
  const confirm = useConfirm();
  const { open, markSeen, remove, editCaption, toggleLike, reply, setHighlight } = useStories();
  const groups = useStories((s) => s.playlist ?? s.groups);
  const start = useStories((s) => s.start);
  const [idx, setIdx] = useState(() => start != null ? Math.min(start, group.stories.length - 1) : Math.max(0, group.stories.findIndex((s) => !s.viewed)));
  const [held, setHeld] = useState(false); // finger down → pause + hide chrome
  const [busyUi, setBusyUi] = useState<"menu" | "reply" | "caption" | "viewers" | null>(null);
  const [pct, setPct] = useState(0);
  const [muted, setMuted] = useState(() => !storySound.on);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState("");
  const [caption, setCaption] = useState("");
  const [sending, setSending] = useState(false);
  const [burst, setBurst] = useState(0);
  const videoHost = useRef<HTMLDivElement>(null);
  const story = group.stories[Math.min(idx, group.stories.length - 1)];
  const paused = held || busyUi != null || !loaded;

  // re-entering the same story (e.g. "back" on the first one) restarts it instead of waiting for a load that never comes
  const goto = useCallback((i: number) => {
    setPct(0);
    if (i !== idx) { setIdx(i); setLoaded(false); }
    else if (group.stories[i]?.media.kind !== "photo") storyVideo().currentTime = 0;
  }, [idx, group.stories]);
  const nextGroup = useCallback(() => { if (groups && viewing + 1 < groups.length) open(viewing + 1); else onClose(); }, [groups, viewing, open, onClose]);
  const prevGroup = useCallback(() => { if (viewing > 0) open(viewing - 1); else goto(0); }, [viewing, open, goto]);
  const next = useCallback(() => { if (idx < group.stories.length - 1) goto(idx + 1); else nextGroup(); }, [idx, group.stories.length, goto, nextGroup]);
  const prev = useCallback(() => { if (idx > 0) goto(idx - 1); else prevGroup(); }, [idx, goto, prevGroup]);

  const sid = story?.id;
  useEffect(() => { if (sid) markSeen(sid); }, [sid, markSeen]);

  // Preload the next photo so taps feel instant.
  useEffect(() => {
    const n = group.stories[idx + 1] ?? groups?.[viewing + 1]?.stories[0];
    if (n?.media.kind === "photo") { const i = new Image(); i.src = n.media.url; }
  }, [idx, group, groups, viewing]);

  // Photo timer (videos report their own progress).
  const isVideo = story.media.kind !== "photo";
  useEffect(() => {
    if (isVideo || paused) return;
    let raf = 0, last = performance.now(), acc = (pct * PHOTO_MS) / 100;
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

  // Mount the shared <video> (see story-video.ts) into this player while a video story is on screen.
  const nextRef = useRef(next);
  useEffect(() => { nextRef.current = next; }, [next]);
  const mediaUrl = story.media.url;
  useEffect(() => {
    const host = videoHost.current;
    if (!isVideo || !host) return;
    const v = storyVideo();
    host.appendChild(v);
    if (v.getAttribute("src") !== mediaUrl) v.src = mediaUrl; else v.currentTime = 0;
    v.muted = !storySound.on;
    const onData = () => setLoaded(true);
    const onTime = () => { if (v.duration) setPct((v.currentTime / v.duration) * 100); };
    const onEnd = () => nextRef.current();
    v.addEventListener("loadeddata", onData); v.addEventListener("error", onData);
    v.addEventListener("timeupdate", onTime); v.addEventListener("ended", onEnd);
    if (v.readyState >= 2) queueMicrotask(onData);
    return () => {
      v.removeEventListener("loadeddata", onData); v.removeEventListener("error", onData);
      v.removeEventListener("timeupdate", onTime); v.removeEventListener("ended", onEnd);
      v.pause();
      if (v.parentNode === host) host.removeChild(v);
    };
  }, [sid, isVideo, mediaUrl]);

  useEffect(() => {
    if (!isVideo) return;
    const v = storyVideo();
    if (paused) { v.pause(); return; }
    v.play().then(() => setSoundBlocked(false)).catch(() => {
      // the WebView refused audible autoplay: keep the story moving muted and offer "tap for sound"
      v.muted = true; setMuted(true); setSoundBlocked(storySound.on);
      void v.play().catch(() => null);
    });
  }, [paused, sid, isVideo]);

  /** Runs inside the tap, so it also unlocks sound on the shared element for every following story. */
  const toggleSound = () => {
    const v = storyVideo();
    const on = muted;
    storySound.on = on; v.muted = !on;
    setMuted(!on); setSoundBlocked(false);
    if (!paused) void v.play().catch(() => null);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (busyUi) return; if (e.key === "Escape") onClose(); else if (e.key === "ArrowRight") next(); else if (e.key === "ArrowLeft") prev(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [busyUi, onClose, next, prev]);

  /* press: short tap = navigate, long press = pause (Instagram hides the chrome while held) */
  const press = useRef<{ t: number; x: number; y: number; timer: number } | null>(null);
  const swiped = useRef(false);
  const onDown = (e: React.PointerEvent) => {
    if (busyUi) return;
    swiped.current = false;
    press.current = { t: Date.now(), x: e.clientX, y: e.clientY, timer: window.setTimeout(() => setHeld(true), 200) };
  };
  const onUp = (e: React.PointerEvent) => {
    const p = press.current; press.current = null;
    if (!p) return;
    clearTimeout(p.timer);
    const wasHeld = held; setHeld(false);
    // a tap = short and (almost) still; anything else was a hold or a swipe
    if (wasHeld || swiped.current || Date.now() - p.t > 300 || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 12) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    haptic.selection();
    if (e.clientX - r.left < r.width * 0.35) prev(); else next();
  };
  const cancelPress = () => { if (press.current) clearTimeout(press.current.timer); setHeld(false); };

  const like = () => {
    if (!story.liked) { setBurst((b) => b + 1); haptic.impact("medium"); } else haptic.selection();
    toggleLike(story.id);
  };
  const send = async () => {
    const msg = text.trim();
    if (!msg || sending) return;
    setSending(true);
    try { await reply(story.id, msg); setText(""); setBusyUi(null); haptic.notify("success"); toast.success(t("storyv.sent")); (document.activeElement as HTMLElement | null)?.blur(); }
    catch (e) { toast.error(errorText(e)); }
    finally { setSending(false); }
  };
  const saveCaption = async () => {
    try { await editCaption(story.id, caption); haptic.notify("success"); setBusyUi(null); } catch (e) { toast.error(errorText(e)); }
  };
  const toggleHighlight = async () => {
    try { await setHighlight(story.id, !story.highlight); haptic.notify("success"); toast.success(t(story.highlight ? "storyh.removed" : "storyh.added")); setBusyUi(null); }
    catch (e) { toast.error(e instanceof ApiError && e.status === 409 ? t("storyh.limit") : errorText(e)); }
  };
  const askDelete = async () => {
    setBusyUi("menu");
    const ok = await confirm({ title: t("story.delete.title"), description: t("story.delete.desc"), confirmLabel: t("common.delete") });
    if (!ok) return setBusyUi(null);
    try { await remove(story.id); haptic.notify("warning"); } catch (e) { toast.error(errorText(e)); setBusyUi(null); }
  };

  const chrome = cn("transition-opacity duration-200", held && "pointer-events-none opacity-0");
  const safeTop = "pt-[calc(0.5rem+var(--sat))]";
  const safeBottom = "pb-[calc(0.75rem+var(--sab))]";

  return (
    <div className="flex h-full flex-col bg-black">
      {/* media card */}
      <motion.div
        className="relative min-h-0 flex-1 touch-none select-none overflow-hidden rounded-b-2xl bg-neutral-950 md:rounded-2xl"
        drag={busyUi ? false : true} dragDirectionLock dragConstraints={{ top: 0, bottom: 0, left: 0, right: 0 }} dragElastic={{ top: 0.25, bottom: 0.6, left: 0.35, right: 0.35 }} dragSnapToOrigin
        onDragStart={() => { swiped.current = true; cancelPress(); }}
        onDragEnd={(_, i) => {
          swiped.current = Math.hypot(i.offset.x, i.offset.y) > 12;
          // horizontal swipe steps story by story (and on into the next/previous person at the ends)
          if (Math.abs(i.offset.x) > Math.abs(i.offset.y)) { if (i.offset.x < -60 || i.velocity.x < -450) { haptic.selection(); next(); } else if (i.offset.x > 60 || i.velocity.x > 450) { haptic.selection(); prev(); } }
          else if (i.offset.y > 110 || i.velocity.y > 600) onClose();
          else if (group.mine && (i.offset.y < -60 || i.velocity.y < -500)) setBusyUi("viewers");
        }}
        onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={cancelPress}
      >
        {story.media.kind === "photo" ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- signed same-origin stream */}
            <img key={`bg-${story.id}`} src={story.media.url} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-2xl" />
            {/* eslint-disable-next-line @next/next/no-img-element -- signed same-origin stream */}
            <img key={story.id} src={story.media.url} alt={story.caption} onLoad={() => setLoaded(true)} onError={() => setLoaded(true)} className="absolute inset-0 size-full object-contain" draggable={false} />
          </>
        ) : (
          <div ref={videoHost} className="absolute inset-0" />
        )}
        {!loaded && <div className="absolute inset-0 grid place-items-center"><Spinner className="size-7 text-white/80" /></div>}
        {isVideo && soundBlocked && (
          <button type="button" onClick={toggleSound} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
            className={cn("absolute left-1/2 top-[calc(5.5rem+var(--sat))] z-10 flex -translate-x-1/2 items-center gap-2 rounded-pill bg-black/55 px-4 py-2 text-[0.875rem] font-semibold backdrop-blur-md", chrome)}>
            <VolumeX className="size-4" />{t("storyv.tapSound")}
          </button>
        )}

        <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/55 to-transparent", chrome)} />
        <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/60 to-transparent", chrome)} />

        {/* ♥ burst */}
        <AnimatePresence>
          {burst > 0 && (
            <motion.div key={burst} className="pointer-events-none absolute inset-0 grid place-items-center"
              initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.15, 1, 1.3] }} transition={{ duration: 0.8, times: [0, 0.25, 0.6, 1] }} onAnimationComplete={() => setBurst(0)}>
              <HeartFill className="size-28 text-[#ff3040] drop-shadow-[0_6px_24px_rgba(0,0,0,.45)]" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* header */}
        <div className={cn("absolute inset-x-0 top-0 px-2.5", safeTop, chrome)} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
          <div className="flex gap-[3px]" aria-hidden>
            {group.stories.map((s, i) => (
              <span key={s.id} className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/35">
                <span className="block h-full rounded-full bg-white" style={{ width: `${i < idx ? 100 : i === idx ? pct : 0}%` }} />
              </span>
            ))}
          </div>
          <div className="mt-2.5 flex items-center gap-2.5">
            {/* same segmented ring as the strip; the story on screen always stays lit */}
            <StoryRing tone="dark" className="size-10" stories={group.stories.map((x, i) => ({ viewed: i < idx || (i > idx && x.viewed) }))}>
              <Avatar name={group.author.name} id={group.author.id} src={group.author.photoUrl ?? undefined} className="size-full" />
            </StoryRing>
            <p className="min-w-0 truncate text-[0.875rem] font-semibold">{group.mine ? t("story.yours") : group.author.name}</p>
            <p className="shrink-0 text-[0.8125rem] text-white/70">{timeAgo(story.createdAt)}</p>
            <div className="ml-auto flex items-center">
              {isVideo && (
                <button type="button" aria-label={muted ? t("storyv.unmute") : t("storyv.mute")} onClick={toggleSound} className="grid size-10 place-items-center rounded-pill outline-none focus-visible:ring-2 focus-visible:ring-white">
                  {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
                </button>
              )}
              {group.mine && (
                <button type="button" aria-label={t("post.menu")} aria-expanded={busyUi === "menu"} onClick={() => setBusyUi(busyUi === "menu" ? null : "menu")} className="grid size-10 place-items-center rounded-pill outline-none focus-visible:ring-2 focus-visible:ring-white">
                  <MoreHorizontal className="size-6" />
                </button>
              )}
              <button type="button" aria-label={t("common.close")} onClick={onClose} className="grid size-10 place-items-center rounded-pill outline-none focus-visible:ring-2 focus-visible:ring-white"><X className="size-7" /></button>
            </div>
          </div>
        </div>

        {/* link sticker + caption */}
        {(story.link || story.caption) && busyUi !== "caption" && (
          <div className={cn("pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2.5 px-4 pb-5 text-center", chrome)}>
            {story.link && (
              <button type="button" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); haptic.impact("light"); openExternal(story.link!.url); }}
                className="pointer-events-auto flex max-w-[85%] items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-[0.9375rem] font-semibold text-[#2481cc] shadow-lg outline-none transition active:scale-95 focus-visible:ring-2 focus-visible:ring-white/70">
                <Link2 className="size-4 shrink-0" /><span className="truncate">{story.link.label || linkHost(story.link.url)}</span>
              </button>
            )}
            {story.caption && <p className="mx-auto inline-block max-w-full rounded-xl bg-black/45 px-3 py-1.5 text-[0.9375rem] leading-snug backdrop-blur-sm">{story.caption}</p>}
          </div>
        )}
      </motion.div>

      {/* bottom bar */}
      <div className={cn("shrink-0 px-3 pt-3", safeBottom, chrome)}>
        {group.mine ? (
          busyUi === "caption" ? (
            <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); void saveCaption(); }}>
              <input autoFocus value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} aria-label={t("story.caption")} placeholder={t("story.captionPh")}
                className="h-11 min-w-0 flex-1 rounded-pill border border-white/40 bg-transparent px-4 text-[0.9375rem] outline-none placeholder:text-white/55 focus:border-white" />
              <button type="button" aria-label={t("common.cancel")} onClick={() => setBusyUi(null)} className="grid size-11 place-items-center rounded-pill"><X className="size-5" /></button>
              <button type="submit" aria-label={t("post.save")} className="grid size-11 place-items-center rounded-pill bg-white text-black"><Check className="size-5" /></button>
            </form>
          ) : (
            <button type="button" onClick={() => setBusyUi("viewers")} className="flex w-full flex-col items-center gap-1 outline-none">
              <ChevronUpIcon className="size-4 text-white/70" />
              <span className="flex items-center gap-2">
                {!!story.viewers?.length && (
                  <span className="flex -space-x-2">
                    {story.viewers.map((v) => <Avatar key={v.id} name={v.name} id={v.id} src={v.photoUrl ?? undefined} className="size-6 ring-2 ring-black" />)}
                  </span>
                )}
                <span className="flex items-center gap-1.5 text-sm font-medium"><Eye className="size-4" />{t("storyv.seenBy", { n: story.views ?? 0 })}</span>
              </span>
            </button>
          )
        ) : (
          <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} enterKeyHint="send"
              onFocus={() => setBusyUi("reply")} onBlur={() => { if (!text.trim()) setBusyUi(null); }}
              placeholder={t("storyv.replyTo", { name: group.author.name.split(" ")[0] })} aria-label={t("storyv.reply")}
              className="h-11 min-w-0 flex-1 rounded-pill border border-white/45 bg-transparent px-4 text-[0.9375rem] outline-none placeholder:text-white/70 focus:border-white" />
            {text.trim() ? (
              <button type="submit" disabled={sending} aria-label={t("comment.send")} className="grid size-11 shrink-0 place-items-center rounded-pill text-white active:scale-90 disabled:opacity-60">
                {sending ? <Spinner className="size-5" /> : <Send className="size-6" />}
              </button>
            ) : (
              <motion.button type="button" whileTap={{ scale: 0.8 }} aria-label={story.liked ? t("post.unlike") : t("post.like")} aria-pressed={story.liked} onClick={like}
                className="grid size-11 shrink-0 place-items-center rounded-pill">
                {story.liked ? <HeartFill className="size-7 text-[#ff3040]" /> : <Heart className="size-7" />}
              </motion.button>
            )}
          </form>
        )}
      </div>

      {/* own story: ⋯ menu */}
      <AnimatePresence>
        {busyUi === "menu" && (
          <Sheet onClose={() => setBusyUi(null)}>
            <div className="divide-y divide-white/10 overflow-hidden rounded-2xl bg-neutral-800">
              <button type="button" onClick={() => { setCaption(story.caption); setBusyUi("caption"); }} className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-[0.9375rem] active:bg-white/10"><Pencil className="size-5" />{t("story.editCaption")}</button>
              <button type="button" onClick={toggleHighlight} className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-[0.9375rem] active:bg-white/10">
                {story.highlight ? <StarFill className="size-5 text-amber-400" /> : <Star className="size-5" />}{t(story.highlight ? "storyh.remove" : "storyh.add")}
              </button>
              <button type="button" onClick={askDelete} className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-[0.9375rem] text-[#ff453a] active:bg-white/10"><Trash2 className="size-5" />{t("common.delete")}</button>
            </div>
            <button type="button" onClick={() => setBusyUi(null)} className="mt-2 h-12 w-full rounded-2xl bg-neutral-800 text-[0.9375rem] font-semibold active:bg-neutral-700">{t("common.cancel")}</button>
          </Sheet>
        )}
        {busyUi === "viewers" && <ViewersSheet storyId={story.id} count={story.views ?? 0} onClose={() => setBusyUi(null)} />}
      </AnimatePresence>
    </div>
  );
}

/** Dark bottom sheet rendered inside the viewer (Base UI portals sit below the z-[70] overlay). */
function Sheet({ onClose, children, className }: { onClose: () => void; children: React.ReactNode; className?: string }) {
  return (
    <motion.div className="absolute inset-0 z-20 flex flex-col justify-end bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 32, stiffness: 330 }}
        drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.8 }} onDragEnd={(_, i) => { if (i.offset.y > 90 || i.velocity.y > 500) onClose(); }}
        onClick={(e) => e.stopPropagation()}
        className={cn("rounded-t-3xl bg-neutral-900 px-3 pb-[calc(0.75rem+var(--sab))] pt-2.5", className)}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-pill bg-white/25" />
        {children}
      </motion.div>
    </motion.div>
  );
}

function ViewersSheet({ storyId, count, onClose }: { storyId: string; count: number; onClose: () => void }) {
  const { t } = useT();
  const [rows, setRows] = useState<Viewer[] | null>(null);
  useEffect(() => {
    let live = true;
    api<Viewer[]>(`/stories/${storyId}/viewers`).then((r) => live && setRows(r)).catch(() => live && setRows([]));
    return () => { live = false; };
  }, [storyId]);
  const likes = rows?.filter((r) => r.liked).length ?? 0;
  return (
    <Sheet onClose={onClose} className="max-h-[70%]">
      <div className="flex items-center gap-4 px-1 pb-3">
        <span className="flex items-center gap-1.5 text-[0.9375rem] font-semibold"><Eye className="size-5" />{count}</span>
        <span className="flex items-center gap-1.5 text-[0.9375rem] font-semibold"><HeartFill className="size-5 text-[#ff3040]" />{likes}</span>
      </div>
      <div className="max-h-[50vh] overflow-y-auto">
        {!rows && <div className="grid place-items-center py-10"><Spinner className="size-6 text-white/70" /></div>}
        {rows?.length === 0 && <p className="py-10 text-center text-sm text-white/60">{t("storyv.noViews")}</p>}
        {rows?.map((v) => (
          <div key={v.id} className="flex items-center gap-3 rounded-xl px-1 py-2">
            <Avatar name={v.name} id={v.id} src={v.photoUrl ?? undefined} className="size-11" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.9375rem] font-semibold">{v.name}</p>
              <p className="truncate text-xs text-white/60">{v.username ? `@${v.username} · ` : ""}{timeAgo(v.at)}</p>
            </div>
            {v.liked && <HeartFill className="size-5 text-[#ff3040]" />}
          </div>
        ))}
      </div>
    </Sheet>
  );
}
