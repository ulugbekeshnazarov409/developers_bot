"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, Check, Image as ImageIcon, Link2, Pencil, RefreshCw, Smile, Trash2, Type, Undo2, X } from "@/components/icons";
import { Spinner } from "@/components/ui/spinner";
import { useBackButton } from "@/hooks/use-telegram-buttons";
import { useT } from "@/i18n";
import { errorText } from "@/lib/error-text";
import { haptic } from "@/lib/haptics";
import { UploadError, uploadMedia } from "@/lib/upload";
import { STORY_VIDEO_SEC, extFor, fitsStory, probeVideo, recorderMime, transcodeVideo, type VideoInfo } from "@/lib/video";
import { cn } from "@/lib/utils";
import { useStories } from "@/store/story-store";

/* ───────────────────────── model ───────────────────────── */

type Pt = [number, number]; // normalised 0..1 of the 9:16 frame
type Stroke = { color: string; width: number; pts: Pt[] }; // width: fraction of frame width
type TextStyle = "plain" | "pill" | "outline";
type Layer = { id: string; text: string; emoji: boolean; color: string; style: TextStyle; font: number; x: number; y: number; size: number; rot: number; scale: number };
type Source = { kind: "photo"; url: string; img: HTMLImageElement } | { kind: "video"; url: string; file: File } | { kind: "canvas"; url: string };
type Mode = "idle" | "draw" | "text" | "sticker" | "link";

const LINK_RE = /^https:\/\/[^\s/$.?#][^\s]*\.[^\s]{2,}$/i;
const withScheme = (u: string) => (/^https?:\/\//i.test(u) ? u.replace(/^http:/i, "https:") : `https://${u}`);
const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

const COLORS = ["#ffffff", "#000000", "#ff3b30", "#ff9500", "#ffcc00", "#34c759", "#00c7be", "#007aff", "#af52de", "#ff2d55"];
const FONTS = [
  { css: "700 1em system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", label: "Classic" },
  { css: "italic 700 1em Georgia, 'Times New Roman', serif", label: "Serif" },
  { css: "700 1em ui-monospace, 'SF Mono', Menlo, monospace", label: "Mono" },
  { css: "700 1em 'Brush Script MT', 'Segoe Script', cursive", label: "Script" },
];
const STICKERS = ["🔥", "🚀", "💻", "⚡️", "🧠", "✅", "❤️", "😂", "😎", "🤯", "👀", "🎉", "💡", "🐛", "☕️", "📱", "🖥️", "⌨️", "🧑‍💻", "👨‍💻", "👩‍💻", "🤖", "🌐", "📦", "🛠️", "⭐️", "💯", "👍", "🙌", "🤝", "📈", "🏆", "🇺🇿", "🎯", "📚", "🕹️"];
/** Export canvas: 2K portrait (1440×2560). Fixed-pixel effects below are authored at 1080 wide and scaled by K. */
const W = 1440, H = 2560, K = W / 1080;
/** Linear backgrounds (135°) for text stories and behind photos. */
const GRADIENTS: [string, string][] = [
  ["#833ab4", "#fd1d1d"], ["#f58529", "#dd2a7b"], ["#4f46e5", "#06b6d4"], ["#0f172a", "#334155"], ["#16a34a", "#a3e635"],
  ["#f43f5e", "#fb923c"], ["#7c3aed", "#ec4899"], ["#0ea5e9", "#22d3ee"], ["#111827", "#7c3aed"], ["#fde047", "#f97316"],
];
const gradientCss = (i: number) => `linear-gradient(135deg, ${GRADIENTS[i][0]}, ${GRADIENTS[i][1]})`;
const uid = () => Math.random().toString(36).slice(2, 9);
const contrast = (hex: string) => (["#ffffff", "#ffcc00", "#34c759", "#00c7be", "#ff9500"].includes(hex) ? "#000000" : "#ffffff");

/* ───────────────────────── export ───────────────────────── */

function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke, w: number, h: number) {
  if (!s.pts.length) return;
  ctx.strokeStyle = s.color; ctx.lineWidth = s.width * w; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(s.pts[0][0] * w, s.pts[0][1] * h);
  for (let i = 1; i < s.pts.length; i++) {
    const [x0, y0] = s.pts[i - 1], [x1, y1] = s.pts[i];
    ctx.quadraticCurveTo(x0 * w, y0 * h, ((x0 + x1) / 2) * w, ((y0 + y1) / 2) * h);
  }
  if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] * w + 0.1, s.pts[0][1] * h);
  ctx.stroke();
}

function drawLayer(ctx: CanvasRenderingContext2D, l: Layer) {
  const px = l.size * W;
  ctx.save();
  ctx.translate(l.x * W, l.y * H); ctx.rotate(l.rot); ctx.scale(l.scale, l.scale);
  ctx.font = l.emoji ? `${px}px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif` : FONTS[l.font].css.replace("1em", `${px}px`);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const lines = l.text.split("\n"), lh = px * 1.22, top = -((lines.length - 1) * lh) / 2;
  if (l.style === "pill" && !l.emoji) {
    const wMax = Math.max(...lines.map((s) => ctx.measureText(s).width));
    const padX = px * 0.45, padY = px * 0.28, bw = wMax + padX * 2, bh = lines.length * lh + padY * 2 - (lh - px);
    ctx.fillStyle = l.color; ctx.beginPath(); ctx.roundRect(-bw / 2, top - px / 2 - padY, bw, bh, px * 0.35); ctx.fill();
  }
  lines.forEach((s, i) => {
    const y = top + i * lh;
    if (l.style === "outline" && !l.emoji) { ctx.lineWidth = px * 0.12; ctx.strokeStyle = contrast(l.color); ctx.lineJoin = "round"; ctx.strokeText(s, 0, y); }
    if (l.style === "plain" && !l.emoji) { ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = px * 0.15; }
    ctx.fillStyle = l.style === "pill" && !l.emoji ? contrast(l.color) : l.color;
    ctx.fillText(s, 0, y);
    ctx.shadowBlur = 0;
  });
  ctx.restore();
}

/** Bakes background (linear gradient or blurred photo) + photo + drawing + text/sticker layers into one 1440×2560 (2K) JPEG. */
async function renderStory(img: HTMLImageElement | null, bg: number, strokes: Stroke[], layers: Layer[]): Promise<File> {
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  if (bg >= 0) {
    const g = ctx.createLinearGradient(0, 0, W, H); // 135° across the frame
    g.addColorStop(0, GRADIENTS[bg][0]); g.addColorStop(1, GRADIENTS[bg][1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (img) {
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const cover = Math.max(W / iw, H / ih);
    if (bg < 0) {
      ctx.filter = `blur(${48 * K}px) brightness(0.7)`;
      ctx.drawImage(img, (W - iw * cover) / 2 - 40 * K, (H - ih * cover) / 2 - 40 * K, iw * cover + 80 * K, ih * cover + 80 * K);
      ctx.filter = "none";
    }
    // on a gradient the photo floats as a rounded-xs card with a margin, like Instagram's "background" mode
    const fit = Math.min(W / iw, H / ih) * (bg >= 0 ? 0.86 : 1);
    const dw = iw * fit, dh = ih * fit, dx = (W - dw) / 2, dy = (H - dh) / 2;
    if (bg >= 0) {
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 60 * K; ctx.shadowOffsetY = 20 * K;
      ctx.beginPath(); ctx.roundRect(dx, dy, dw, dh, 36 * K); ctx.fillStyle = "#000"; ctx.fill(); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.roundRect(dx, dy, dw, dh, 36 * K); ctx.clip(); ctx.drawImage(img, dx, dy, dw, dh); ctx.restore();
    } else ctx.drawImage(img, dx, dy, dw, dh);
  }
  strokes.forEach((s) => drawStroke(ctx, s, W, H));
  layers.forEach((l) => drawLayer(ctx, l));
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.92));
  if (!blob) throw new Error("render failed");
  return new File([blob], "story.jpg", { type: "image/jpeg" });
}

const loadImage = (url: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });

/* ───────────────────────── small UI bits ───────────────────────── */

function RoundBtn({ label, onClick, children, active, className }: { label: string; onClick: () => void; children: React.ReactNode; active?: boolean; className?: string }) {
  return (
    <button type="button" aria-label={label} aria-pressed={active} onClick={(e) => { e.stopPropagation(); haptic.selection(); onClick(); }}
      className={cn("grid size-11 place-items-center rounded-pill outline-none transition active:scale-90 focus-visible:ring-2 focus-visible:ring-white", active ? "bg-white text-black" : "bg-black/35 text-white backdrop-blur-sm hover:bg-black/50", className)}>
      {children}
    </button>
  );
}

function Palette({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="no-scrollbar flex justify-center gap-2.5 overflow-x-auto px-4 py-2">
      {COLORS.map((c) => (
        <button key={c} type="button" aria-label={c} onClick={(e) => { e.stopPropagation(); haptic.selection(); onChange(c); }}
          className={cn("size-7 shrink-0 rounded-full border-2 transition-transform", value === c ? "scale-125 border-white" : "border-white/60")} style={{ background: c }} />
      ))}
    </div>
  );
}

/* ───────────────────────── camera ───────────────────────── */

const clock = (sec: number) => { const n = Math.floor(sec); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; };

/** White ring around the shutter; while recording it fills clockwise with the story gradient (one lap = one minute). */
function RecordRing({ progress }: { progress: number | null }) {
  const gid = useId();
  const r = 35, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 76 76" aria-hidden className="pointer-events-none absolute inset-0 size-full -rotate-90">
      <defs><linearGradient id={gid} x1="76" y1="0" x2="0" y2="76" gradientUnits="userSpaceOnUse"><stop offset="0%" stopColor="#2aa3ef" /><stop offset="100%" stopColor="#2fbf9e" /></linearGradient></defs>
      <circle cx="38" cy="38" r={r} fill="none" stroke={progress === null ? "#fff" : "rgba(255,255,255,0.35)"} strokeWidth={progress === null ? 4 : 3} />
      {progress !== null && <circle cx="38" cy="38" r={r} fill="none" stroke={`url(#${gid})`} strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, progress))} />}
    </svg>
  );
}

function Camera({ onShot, onPick, onText, onClose }: { onShot: (blob: Blob) => void; onPick: () => void; onText: () => void; onClose: () => void }) {
  const { t } = useT();
  const video = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState<"user" | "environment">("environment");
  const [state, setState] = useState<"starting" | "live" | "denied">("starting");
  const [flash, setFlash] = useState(false);

  const stream = useRef<MediaStream | null>(null);
  const [rec, setRec] = useState<{ start: number; elapsed: number } | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const holdTimer = useRef(0);
  const pressed = useRef(false);

  // The microphone track outlives camera flips, so flipping asks Telegram for the camera only (no second mic prompt).
  const mic = useRef<MediaStreamTrack | null>(null);
  useEffect(() => () => { mic.current?.stop(); mic.current = null; }, []);

  useEffect(() => {
    let s: MediaStream | null = null, live = true;
    if (!navigator.mediaDevices?.getUserMedia) { queueMicrotask(() => setState("denied")); return; }
    // up to 2K: the browser picks the best mode the sensor offers (usually 1080p, 1440p on newer phones)
    const video_ = { facingMode: facing, width: { ideal: 2560 }, height: { ideal: 1440 }, frameRate: { ideal: 30 } };
    const haveMic = mic.current?.readyState === "live";
    // first open: camera + microphone in one request (one permission dialog); fall back to a silent camera if refused
    const req = haveMic
      ? navigator.mediaDevices.getUserMedia({ video: video_, audio: false })
      : navigator.mediaDevices.getUserMedia({ video: video_, audio: true }).catch(() => navigator.mediaDevices.getUserMedia({ video: video_, audio: false }));
    req.then((x) => {
      if (!live) { x.getVideoTracks().forEach((t) => t.stop()); x.getAudioTracks().forEach((t) => { if (!mic.current) mic.current = t; else t.stop(); }); return; }
      const a = x.getAudioTracks()[0];
      if (a && !mic.current) mic.current = a;
      const out = new MediaStream([...x.getVideoTracks(), ...(mic.current ? [mic.current] : [])]);
      s = out; stream.current = out;
      if (video.current) { video.current.srcObject = new MediaStream(x.getVideoTracks()); void video.current.play().catch(() => null); }
      setState("live");
    }).catch(() => live && setState("denied"));
    return () => { live = false; s?.getVideoTracks().forEach((t) => t.stop()); stream.current = null; };
  }, [facing]);

  const startRec = () => {
    const mime = recorderMime();
    if (!stream.current || !mime) return false;
    const parts: Blob[] = [];
    // record at full quality (≈ what phone cameras use); clips too big for the media store are fitted on Share
    const vs = stream.current.getVideoTracks()[0]?.getSettings();
    const px = (vs?.width ?? 1920) * (vs?.height ?? 1080);
    const r = new MediaRecorder(stream.current, { mimeType: mime, videoBitsPerSecond: px > 2_100_000 ? 12_000_000 : 8_000_000, audioBitsPerSecond: 128_000 });
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    const t0 = performance.now();
    r.onstop = () => {
      recorder.current = null; setRec(null);
      if (performance.now() - t0 < 700 || !parts.length) return; // a flinch, not a clip
      onShot(new File(parts, `story.${extFor(mime)}`, { type: mime.split(";")[0] }));
    };
    r.start(1000);
    recorder.current = r;
    haptic.impact("heavy");
    setRec({ start: t0, elapsed: 0 });
    return true;
  };
  const stopRec = () => { if (recorder.current?.state === "recording") { haptic.impact("light"); recorder.current.stop(); } };

  // recording clock + hard stop at one minute
  useEffect(() => {
    if (!rec) return;
    let raf = 0;
    const tick = () => {
      const elapsed = (performance.now() - rec.start) / 1000;
      if (elapsed >= STORY_VIDEO_SEC) { stopRec(); return; }
      setRec((r) => (r ? { ...r, elapsed } : r));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [rec?.start]); // eslint-disable-line react-hooks/exhaustive-deps

  // tap = photo, press-and-hold = video (Instagram/Telegram gesture)
  const onShutterDown = () => {
    if (state !== "live") return;
    pressed.current = true;
    holdTimer.current = window.setTimeout(() => { holdTimer.current = 0; if (pressed.current) startRec(); }, 280);
  };
  const onShutterUp = () => {
    if (!pressed.current) return;
    pressed.current = false;
    if (holdTimer.current) { clearTimeout(holdTimer.current); holdTimer.current = 0; shoot(); return; }
    stopRec();
  };

  const shoot = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    haptic.impact("medium"); setFlash(true); setTimeout(() => setFlash(false), 140);
    const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight;
    const ctx = c.getContext("2d")!;
    if (facing === "user") { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(v, 0, 0);
    c.toBlob((b) => b && onShot(b), "image/jpeg", 0.92);
  };

  return (
    <div className="relative flex h-full flex-col">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-b-3xl bg-neutral-900">
        <video ref={video} playsInline muted className={cn("absolute inset-0 size-full object-cover", facing === "user" && "-scale-x-100", state !== "live" && "opacity-0")} />
        {state === "starting" && <div className="absolute inset-0 grid place-items-center"><Spinner className="size-6 text-white/70" /></div>}
        {state === "denied" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center">
            <ImageIcon className="size-10 text-white/60" />
            <p className="text-sm text-white/75">{t("storyx.noCamera")}</p>
            <div className="flex gap-2">
              <button type="button" onClick={onPick} className="h-11 rounded-pill bg-white px-6 text-sm font-semibold text-black active:scale-95">{t("media.gallery")}</button>
              <button type="button" onClick={onText} className="h-11 rounded-pill bg-white/15 px-6 text-sm font-semibold text-white active:scale-95">Aa {t("storyx.textStory")}</button>
            </div>
          </div>
        )}
        <AnimatePresence>{flash && <motion.div initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-white" />}</AnimatePresence>
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3 pt-[calc(0.75rem+var(--sat))]">
          <RoundBtn label={t("common.close")} onClick={onClose}><X className="size-6" /></RoundBtn>
          {rec
            ? <span className="flex items-center gap-1.5 rounded-pill bg-red-500 px-3 py-1.5 text-sm font-semibold tabular-nums text-white"><span className="size-2 animate-pulse rounded-full bg-white" />{clock(rec.elapsed)} / {clock(STORY_VIDEO_SEC)}</span>
            : <span className="rounded-pill bg-black/35 px-3 py-1.5 text-sm font-semibold text-white backdrop-blur-sm">{t("storyx.new")}</span>}
          <RoundBtn label={t("storyx.textStory")} onClick={onText}><span className="text-base font-bold">Aa</span></RoundBtn>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-around px-6 pb-[calc(1.5rem+var(--sab))] pt-5">
        <button type="button" aria-label={t("media.gallery")} onClick={onPick} className="grid size-12 place-items-center rounded-xl border-2 border-white/80 bg-white/10 text-white active:scale-90"><ImageIcon className="size-5" /></button>
        <div className="relative flex flex-col items-center">
          <button type="button" aria-label={t("storyx.shoot")} disabled={state !== "live"}
            onPointerDown={onShutterDown} onPointerUp={onShutterUp} onPointerLeave={onShutterUp} onPointerCancel={onShutterUp}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); shoot(); } }}
            onContextMenu={(e) => e.preventDefault()}
            className={cn("relative grid size-[4.75rem] touch-none select-none place-items-center rounded-full transition-transform duration-200 disabled:opacity-40", rec ? "scale-[1.22]" : "active:scale-90")}>
            <RecordRing progress={rec ? rec.elapsed / STORY_VIDEO_SEC : null} />
            <span className={cn("bg-white transition-all duration-200", rec ? "size-7 rounded-lg bg-red-500" : "size-[3.9rem] rounded-full")} />
          </button>
          <span className="pointer-events-none absolute -bottom-6 whitespace-nowrap text-[0.75rem] font-medium text-white/60">{t("storyx.holdHint")}</span>
        </div>
        <button type="button" aria-label={t("storyx.flip")} disabled={state === "denied"} onClick={() => { haptic.selection(); setFacing((f) => (f === "user" ? "environment" : "user")); }}
          className="grid size-12 place-items-center rounded-pill bg-white/15 text-white active:scale-90 disabled:opacity-40"><RefreshCw className="size-5" /></button>
      </div>
    </div>
  );
}

/* ───────────────────────── editor ───────────────────────── */

function Editor({ source, onBack, onDone }: { source: Source; onBack: () => void; onDone: () => void }) {
  const { t } = useT();
  const publish = useStories((s) => s.publish);
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>("idle");
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [layers, setLayers] = useState<Layer[]>([]);
  const [brush, setBrush] = useState({ color: "#ffffff", width: 0.012 });
  const [draft, setDraft] = useState<{ id?: string; text: string; color: string; style: TextStyle; font: number } | null>(null);
  const [caption, setCaption] = useState("");
  const [link, setLink] = useState<{ url: string; label: string } | null>(null);
  const [linkDraft, setLinkDraft] = useState({ url: "", label: "" });
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<{ k: "opt" | "up"; p: number } | null>(null);
  const [vinfo, setVinfo] = useState<VideoInfo | null>(null);
  useEffect(() => {
    if (source.kind !== "video") return;
    let live = true;
    probeVideo(source.file).then((i) => live && setVinfo(i)).catch(() => null);
    return () => { live = false; };
  }, [source]);
  const [dragging, setDragging] = useState<string | null>(null);
  const [overTrash, setOverTrash] = useState(false);
  const photo = source.kind !== "video"; // photos and text stories are composited; videos upload as-is
  const [bg, setBg] = useState(source.kind === "canvas" ? 0 : -1); // -1 = blurred photo backdrop

  /* drawing canvas: keep its backing store in sync with the frame size and redraw on change */
  const redraw = useCallback((extra?: Stroke) => {
    const c = canvas.current, f = frame.current;
    if (!c || !f) return;
    const dpr = window.devicePixelRatio || 1, w = f.clientWidth, h = f.clientHeight;
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    [...strokes, ...(extra ? [extra] : [])].forEach((s) => drawStroke(ctx, s, w, h));
  }, [strokes]);
  useEffect(() => { redraw(); const ro = new ResizeObserver(() => redraw()); if (frame.current) ro.observe(frame.current); return () => ro.disconnect(); }, [redraw]);

  const norm = (e: React.PointerEvent): Pt => { const r = frame.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  const live = useRef<Stroke | null>(null);
  const drawHandlers = mode === "draw" ? {
    onPointerDown: (e: React.PointerEvent) => { (e.target as Element).setPointerCapture(e.pointerId); live.current = { color: brush.color, width: brush.width, pts: [norm(e)] }; redraw(live.current); },
    onPointerMove: (e: React.PointerEvent) => { if (!live.current) return; live.current.pts.push(norm(e)); redraw(live.current); },
    onPointerUp: () => { const s = live.current; live.current = null; if (s) setStrokes((x) => [...x, s]); },
  } : {};

  /* layer gestures: one finger moves, two fingers scale + rotate; drop on the bin to delete */
  const gesture = useRef<{ id: string; pts: Map<number, Pt>; start: { l: Layer; a: Pt; b?: Pt }; moved: boolean } | null>(null);
  const onLayerDown = (l: Layer) => (e: React.PointerEvent) => {
    if (mode !== "idle") return;
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const p = norm(e);
    const g = gesture.current?.id === l.id ? gesture.current : { id: l.id, pts: new Map<number, Pt>(), start: { l, a: p }, moved: false };
    g.pts.set(e.pointerId, p);
    const arr = [...g.pts.values()];
    g.start = { l: layers.find((x) => x.id === l.id) ?? l, a: arr[0], b: arr[1] };
    gesture.current = g;
    setLayers((xs) => [...xs.filter((x) => x.id !== l.id), xs.find((x) => x.id === l.id)!]); // bring to front
  };
  const onLayerMove = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g || !g.pts.has(e.pointerId)) return;
    g.pts.set(e.pointerId, norm(e));
    const arr = [...g.pts.values()], s = g.start;
    let patch: Partial<Layer>;
    if (arr.length >= 2 && s.b) {
      const [a, b] = arr, aspect = frame.current ? frame.current.clientHeight / frame.current.clientWidth : 16 / 9;
      const d0 = Math.hypot(s.b[0] - s.a[0], (s.b[1] - s.a[1]) * aspect), d1 = Math.hypot(b[0] - a[0], (b[1] - a[1]) * aspect);
      const r0 = Math.atan2((s.b[1] - s.a[1]) * aspect, s.b[0] - s.a[0]), r1 = Math.atan2((b[1] - a[1]) * aspect, b[0] - a[0]);
      patch = { scale: Math.min(6, Math.max(0.3, s.l.scale * (d1 / (d0 || 1)))), rot: s.l.rot + (r1 - r0), x: s.l.x + ((a[0] + b[0]) / 2 - (s.a[0] + s.b[0]) / 2), y: s.l.y + ((a[1] + b[1]) / 2 - (s.a[1] + s.b[1]) / 2) };
    } else {
      const [p] = arr;
      if (Math.hypot(p[0] - s.a[0], p[1] - s.a[1]) > 0.01) g.moved = true;
      patch = { x: s.l.x + p[0] - s.a[0], y: s.l.y + p[1] - s.a[1] };
      const over = p[1] > 0.86 && Math.abs(p[0] - 0.5) < 0.18;
      if (over !== overTrash) { setOverTrash(over); if (over) haptic.impact("light"); }
    }
    if (g.moved || arr.length >= 2) { g.moved = true; setDragging(g.id); }
    setLayers((xs) => xs.map((x) => (x.id === g.id ? { ...x, ...patch } : x)));
  };
  const onLayerUp = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g) return;
    g.pts.delete(e.pointerId);
    if (g.pts.size > 0) { const arr = [...g.pts.values()]; g.start = { l: layers.find((x) => x.id === g.id)!, a: arr[0] }; return; }
    const l = layers.find((x) => x.id === g.id);
    if (overTrash) { setLayers((xs) => xs.filter((x) => x.id !== g.id)); haptic.notify("warning"); }
    else if (!g.moved && l && !l.emoji) { setDraft({ id: l.id, text: l.text, color: l.color, style: l.style, font: l.font }); setMode("text"); }
    gesture.current = null; setDragging(null); setOverTrash(false);
  };

  const commitText = () => {
    const d = draft;
    setMode("idle"); setDraft(null);
    if (!d) return;
    const text = d.text.trim();
    if (!text) { if (d.id) setLayers((xs) => xs.filter((x) => x.id !== d.id)); return; }
    if (d.id) setLayers((xs) => xs.map((x) => (x.id === d.id ? { ...x, text, color: d.color, style: d.style, font: d.font } : x)));
    else setLayers((xs) => [...xs, { id: uid(), text, emoji: false, color: d.color, style: d.style, font: d.font, x: 0.5, y: 0.42, size: 0.075, rot: 0, scale: 1 }]);
  };
  const addSticker = (s: string) => {
    setLayers((xs) => [...xs, { id: uid(), text: s, emoji: true, color: "#fff", style: "plain", font: 0, x: 0.5, y: 0.45, size: 0.2, rot: 0, scale: 1 }]);
    setMode("idle");
  };

  const share = async () => {
    setBusy(true);
    // created synchronously in the tap: WebViews only let an AudioContext run if it starts from a gesture
    const ac = source.kind === "video" && typeof AudioContext !== "undefined" ? new AudioContext() : null;
    void ac?.resume().catch(() => null);
    try {
      let file: File;
      if (source.kind === "video") {
        file = source.file;
        // longer than a minute or too heavy for the media store → re-encode (first 60 s, fitted bitrate) in the browser
        if (!vinfo || !fitsStory(file, vinfo)) {
          setPhase({ k: "opt", p: 0 });
          try { file = await transcodeVideo(file, { audioContext: ac ?? undefined, onProgress: (p) => setPhase({ k: "opt", p }) }); }
          catch { throw new UploadError("size", "cannot fit"); }
        }
      } else file = await renderStory(source.kind === "photo" ? source.img : null, bg, strokes, layers);
      setPhase({ k: "up", p: 0 });
      await publish(await uploadMedia(file, (p) => setPhase({ k: "up", p }), { maxEdge: 2560 }), caption.trim(), link);
      haptic.notify("success");
      toast.success(t("story.published"));
      onDone();
    } catch (e) {
      haptic.notify("error");
      toast.error(e instanceof UploadError ? t(e.code === "size" ? "story.tooBig" : "story.badType") : errorText(e));
    } finally { setBusy(false); setPhase(null); void ac?.close().catch(() => null); }
  };

  useBackButton(mode !== "idle" ? () => (mode === "text" ? commitText() : setMode("idle")) : onBack);

  const textCss = (l: { color: string; style: TextStyle; font: number }): React.CSSProperties => ({
    font: FONTS[l.font].css, color: l.style === "pill" ? contrast(l.color) : l.color,
    background: l.style === "pill" ? l.color : undefined, padding: l.style === "pill" ? "0.28em 0.45em" : undefined, borderRadius: "0.35em",
    WebkitTextStroke: l.style === "outline" ? `0.12em ${contrast(l.color)}` : undefined, paintOrder: "stroke fill",
    textShadow: l.style === "plain" ? "0 0.05em 0.3em rgba(0,0,0,.35)" : undefined, lineHeight: 1.22, whiteSpace: "pre", textAlign: "center",
  });

  return (
    <div className="relative flex h-full flex-col">
      {/* 9:16 canvas */}
      <div className="relative min-h-0 flex-1 px-0 pt-[calc(var(--sat))]">
        <div ref={frame} className="relative mx-auto aspect-[9/16] h-full max-w-full overflow-hidden rounded-3xl bg-neutral-900 [container-type:inline-size]" {...drawHandlers}
          style={{ touchAction: "none", background: bg >= 0 ? gradientCss(bg) : undefined }}
          onClick={source.kind === "canvas" && mode === "idle" && !layers.length && !strokes.length ? () => { setDraft({ text: "", color: "#ffffff", style: "plain", font: 0 }); setMode("text"); } : undefined}>
          {source.kind === "canvas" ? (
            !layers.length && !strokes.length && mode === "idle" && <p className="absolute inset-0 grid place-items-center px-8 text-center text-[7cqw] font-bold text-white/70">{t("storyx.tapToType")}</p>
          ) : source.kind === "photo" ? (
            bg >= 0 ? (
              // eslint-disable-next-line @next/next/no-img-element -- local object URL
              <img src={source.url} alt="" className="absolute left-1/2 top-1/2 max-h-[86%] max-w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-[3.3cqw] object-contain shadow-2xl" draggable={false} />
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
                <img src={source.url} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover opacity-70 blur-2xl" />
                {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
                <img src={source.url} alt="" className="absolute inset-0 size-full object-contain" draggable={false} />
              </>
            )
          ) : (
            <>
              <video src={source.url} autoPlay loop muted playsInline className="absolute inset-0 size-full object-contain" />
              {vinfo && Number.isFinite(vinfo.duration) && (
                <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-pill bg-black/55 px-3 py-1 text-[0.75rem] font-semibold tabular-nums text-white backdrop-blur-sm">
                  {vinfo.duration > STORY_VIDEO_SEC + 0.5 ? t("storyx.trimmed", { n: STORY_VIDEO_SEC }) : clock(vinfo.duration)}
                </span>
              )}
            </>
          )}
          <canvas ref={canvas} className={cn("absolute inset-0 size-full", mode !== "draw" && "pointer-events-none")} />

          {layers.map((l) => (
            <div key={l.id} onPointerDown={onLayerDown(l)} onPointerMove={onLayerMove} onPointerUp={onLayerUp} onPointerCancel={onLayerUp}
              className={cn("absolute left-0 top-0 cursor-grab select-none", mode !== "idle" && "pointer-events-none", draft?.id === l.id && "opacity-0", dragging === l.id && overTrash && "opacity-50")}
              style={{ transform: `translate(${l.x * 100}cqw, ${l.y * 177.78}cqw) translate(-50%, -50%) rotate(${l.rot}rad) scale(${l.scale * (dragging === l.id && overTrash ? 0.6 : 1)})`, fontSize: `${l.size * 100}cqw`, touchAction: "none" }}>
              {l.emoji ? <span style={{ lineHeight: 1 }}>{l.text}</span> : <span className="inline-block" style={textCss(l)}>{l.text}</span>}
            </div>
          ))}

          {/* top tools */}
          {mode === "idle" && (
            <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
              <RoundBtn label={t("common.back")} onClick={onBack}><X className="size-6" /></RoundBtn>
              <div className="flex gap-2">
                <RoundBtn label={t("storyl.add")} active={!!link} onClick={() => { setLinkDraft(link ?? { url: "", label: "" }); setMode("link"); }}><Link2 className="size-5" /></RoundBtn>
              {photo && (
                <div className="flex gap-2">
                  {strokes.length > 0 && <RoundBtn label={t("storyx.undo")} onClick={() => setStrokes((s) => s.slice(0, -1))}><Undo2 className="size-5" /></RoundBtn>}
                  <RoundBtn label={t("storyx.background")} onClick={() => setBg((b) => (source.kind === "canvas" ? (b + 1) % GRADIENTS.length : b + 1 >= GRADIENTS.length ? -1 : b + 1))}>
                    <span className="size-6 rounded-full border-2 border-white" style={{ background: bg >= 0 ? gradientCss(bg) : "conic-gradient(#833ab4,#fd1d1d,#fcb045,#22d3ee,#833ab4)" }} />
                  </RoundBtn>
                  <RoundBtn label={t("storyx.text")} onClick={() => { setDraft({ text: "", color: "#ffffff", style: "plain", font: 0 }); setMode("text"); }}><Type className="size-5" /></RoundBtn>
                  <RoundBtn label={t("storyx.sticker")} onClick={() => setMode("sticker")}><Smile className="size-5" /></RoundBtn>
                  <RoundBtn label={t("storyx.draw")} onClick={() => setMode("draw")}><Pencil className="size-5" /></RoundBtn>
                </div>
              )}
              </div>
            </div>
          )}

          {/* draw mode chrome */}
          {mode === "draw" && (
            <>
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-3">
                <div className="pointer-events-auto flex gap-2">
                  <RoundBtn label={t("storyx.undo")} onClick={() => setStrokes((s) => s.slice(0, -1))}><Undo2 className="size-5" /></RoundBtn>
                  {[0.008, 0.014, 0.024].map((w) => (
                    <RoundBtn key={w} label={`${w}`} active={brush.width === w} onClick={() => setBrush((b) => ({ ...b, width: w }))}>
                      <span className="rounded-full bg-current" style={{ width: w * 700, height: w * 700 }} />
                    </RoundBtn>
                  ))}
                </div>
                <button type="button" onClick={() => setMode("idle")} className="pointer-events-auto h-10 rounded-pill bg-white px-4 text-sm font-semibold text-black">{t("common.done")}</button>
              </div>
              <div className="pointer-events-auto absolute inset-x-0 bottom-3"><Palette value={brush.color} onChange={(color) => setBrush((b) => ({ ...b, color }))} /></div>
            </>
          )}

          {/* link sticker preview (same spot the viewer renders it) */}
          {link && mode === "idle" && (
            <button type="button" onClick={() => { setLinkDraft(link); setMode("link"); }}
              className="absolute bottom-5 left-1/2 flex max-w-[80%] -translate-x-1/2 items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-[0.9375rem] font-semibold text-[#2481cc] shadow-lg">
              <Link2 className="size-4 shrink-0" /><span className="truncate">{link.label || hostOf(link.url)}</span>
            </button>
          )}

          {/* bin while dragging a layer */}
          <AnimatePresence>
            {dragging && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, scale: overTrash ? 1.2 : 1 }} exit={{ opacity: 0, y: 12 }}
                className={cn("pointer-events-none absolute bottom-6 left-1/2 grid size-14 -translate-x-1/2 place-items-center rounded-pill border-2 border-white/80", overTrash ? "bg-destructive" : "bg-black/40")}>
                <Trash2 className="size-6 text-white" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* caption + share */}
      <div className="flex shrink-0 items-center gap-2 px-3 pb-[calc(0.75rem+var(--sab))] pt-3">
        <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} placeholder={t("story.captionPh")} aria-label={t("story.caption")}
          className="h-12 min-w-0 flex-1 rounded-pill bg-white/12 px-5 text-[0.9375rem] text-white outline-none placeholder:text-white/50 focus-visible:ring-2 focus-visible:ring-white/60" />
        <button type="button" onClick={share} disabled={busy || mode !== "idle" || (source.kind === "canvas" && !layers.length && !strokes.length)}
          className="flex h-12 shrink-0 items-center gap-1.5 rounded-pill bg-primary pl-5 pr-4 text-[0.9375rem] font-semibold text-primary-foreground transition active:scale-95 disabled:opacity-60">
          {busy ? <Spinner className="size-4" /> : null}
          {phase ? <span className="tabular-nums">{t(phase.k === "opt" ? "storyx.optimizing" : "storyx.uploadingPct", { n: Math.round(phase.p * 100) })}</span> : t("storyx.share")}
          {!busy && <ArrowRight className="size-4" />}
        </button>
      </div>

      {/* link sticker editor */}
      <AnimatePresence>
        {mode === "link" && (() => {
          const url = withScheme(linkDraft.url.trim());
          const ok = LINK_RE.test(url);
          const save = () => { if (!ok) return; setLink({ url, label: linkDraft.label.trim() }); haptic.selection(); setMode("idle"); };
          return (
            <motion.form key="link" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onSubmit={(e) => { e.preventDefault(); save(); }}
              className="absolute inset-0 z-10 flex flex-col bg-black/75 px-4 pt-[calc(0.75rem+var(--sat))] backdrop-blur-sm">
              <div className="flex items-center justify-between">
                {link ? <button type="button" onClick={() => { setLink(null); setMode("idle"); }} className="h-10 rounded-pill px-3 text-sm font-semibold text-[#ff453a]">{t("storyl.remove")}</button> : <span />}
                <button type="submit" disabled={!ok} className="flex h-10 items-center gap-1.5 rounded-pill bg-white px-4 text-sm font-semibold text-black disabled:opacity-50"><Check className="size-4" />{t("common.done")}</button>
              </div>
              <div className="mx-auto mt-[18vh] w-full max-w-sm space-y-3">
                <p className="text-center text-lg font-semibold">{t("storyl.title")}</p>
                <input autoFocus value={linkDraft.url} onChange={(e) => setLinkDraft((d) => ({ ...d, url: e.target.value }))} inputMode="url" type="url" autoCapitalize="none" autoCorrect="off" placeholder="https://" aria-label={t("storyl.url")} maxLength={500}
                  className="h-12 w-full rounded-xl bg-white/12 px-4 text-[0.9375rem] text-white outline-none placeholder:text-white/45 focus-visible:ring-2 focus-visible:ring-white/60" />
                <input value={linkDraft.label} onChange={(e) => setLinkDraft((d) => ({ ...d, label: e.target.value }))} maxLength={40} placeholder={t("storyl.labelPh")} aria-label={t("storyl.label")}
                  className="h-12 w-full rounded-xl bg-white/12 px-4 text-[0.9375rem] text-white outline-none placeholder:text-white/45 focus-visible:ring-2 focus-visible:ring-white/60" />
                {ok && (
                  <div className="flex justify-center pt-2">
                    <span className="flex max-w-full items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-[0.9375rem] font-semibold text-[#2481cc]"><Link2 className="size-4 shrink-0" /><span className="truncate">{linkDraft.label.trim() || hostOf(url)}</span></span>
                  </div>
                )}
              </div>
            </motion.form>
          );
        })()}
      </AnimatePresence>

      {/* text editor overlay */}
      <AnimatePresence>
        {mode === "text" && draft && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-10 flex flex-col bg-black/70 backdrop-blur-[2px]">
            <div className="flex items-center justify-between p-3 pt-[calc(0.75rem+var(--sat))]">
              <div className="flex gap-2">
                <RoundBtn label={t("storyx.style")} onClick={() => setDraft((d) => d && { ...d, style: d.style === "plain" ? "pill" : d.style === "pill" ? "outline" : "plain" })}>
                  <span className={cn("grid size-6 place-items-center rounded-md text-sm font-bold", draft.style === "pill" ? "bg-white text-black" : draft.style === "outline" ? "border border-white" : "")}>A</span>
                </RoundBtn>
                <button type="button" onClick={() => setDraft((d) => d && { ...d, font: (d.font + 1) % FONTS.length })}
                  className="h-11 rounded-pill bg-black/35 px-4 text-sm text-white" style={{ font: FONTS[draft.font].css.replace("1em", "15px") }}>{FONTS[draft.font].label}</button>
              </div>
              <button type="button" onClick={commitText} className="flex h-10 items-center gap-1.5 rounded-pill bg-white px-4 text-sm font-semibold text-black"><Check className="size-4" />{t("common.done")}</button>
            </div>
            <div className="grid min-h-0 flex-1 place-items-center px-6 [container-type:inline-size]">
              <textarea autoFocus value={draft.text} onChange={(e) => setDraft((d) => d && { ...d, text: e.target.value })} rows={3} maxLength={160} placeholder={t("storyx.textPh")}
                className="w-full resize-none bg-transparent text-center outline-none placeholder:text-white/40"
                style={{ ...textCss(draft), whiteSpace: "pre-wrap", fontSize: "9cqw", background: "transparent", padding: 0, color: draft.style === "pill" ? draft.color : draft.color }} />
            </div>
            <div className="pb-[calc(0.75rem+var(--sab))]"><Palette value={draft.color} onChange={(color) => setDraft((d) => d && { ...d, color })} /></div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* sticker tray */}
      <AnimatePresence>
        {mode === "sticker" && (
          <motion.div className="absolute inset-0 z-10 flex flex-col justify-end bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMode("idle")}>
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()} className="max-h-[60%] overflow-y-auto rounded-t-3xl bg-neutral-900 px-3 pb-[calc(1rem+var(--sab))] pt-3">
              <div className="mx-auto mb-3 h-1 w-10 rounded-pill bg-white/25" />
              <div className="grid grid-cols-6 gap-1">
                {STICKERS.map((s) => (
                  <button key={s} type="button" onClick={() => { haptic.selection(); addSticker(s); }} className="grid aspect-square place-items-center rounded-2xl text-[2rem] active:scale-90 active:bg-white/10">{s}</button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────────────────── shell ───────────────────────── */

/** Instagram/Telegram-style story creator: live camera (or gallery) → draw, text, stickers, caption → share. */
export function StoryEditor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  const [source, setSource] = useState<Source | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => { setSource((s) => { if (s && s.kind !== "canvas") URL.revokeObjectURL(s.url); return null; }); }, []);
  const close = useCallback(() => { reset(); onClose(); }, [reset, onClose]);

  const fromBlob = async (blob: Blob, file?: File) => {
    const url = URL.createObjectURL(blob);
    if (blob.type.startsWith("video/")) { setSource({ kind: "video", url, file: file ?? (blob instanceof File ? blob : new File([blob], `story.${extFor(blob.type)}`, { type: blob.type })) }); return; }
    try { setSource({ kind: "photo", url, img: await loadImage(url) }); }
    catch { URL.revokeObjectURL(url); toast.error(t("story.badType")); }
  };

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div key="story-editor" role="dialog" aria-modal="true" aria-label={t("storyx.new")}
          initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }} transition={{ type: "spring", damping: 32, stiffness: 340 }}
          className="fixed inset-0 z-[70] flex justify-center bg-black text-white">
          <input ref={input} type="file" accept="image/*,video/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void fromBlob(f, f); e.target.value = ""; }} />
          <div className="h-full w-full max-w-[480px]">
            {source
              ? <Editor key={source.url} source={source} onBack={reset} onDone={close} />
              : <CameraStage onShot={(b) => void fromBlob(b)} onPick={() => input.current?.click()} onText={() => setSource({ kind: "canvas", url: `canvas-${Date.now()}` })} onClose={close} />}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CameraStage(props: { onShot: (blob: Blob) => void; onPick: () => void; onText: () => void; onClose: () => void }) {
  useBackButton(props.onClose);
  return <Camera {...props} />;
}
