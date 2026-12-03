import { MAX_VIDEO_BYTES } from "@/lib/upload";

/** Stories: at most one minute of video. */
export const STORY_VIDEO_SEC = 60;

/** Best container MediaRecorder offers here — MP4/H.264 first (plays everywhere, Telegram treats it as a real video), WebM as a fallback. */
export function recorderMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const c = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1,mp4a", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  return c.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
}
export const extFor = (mime: string) => (mime.startsWith("video/mp4") ? "mp4" : "webm");

export type VideoInfo = { duration: number; width: number; height: number };

/** Reads duration + dimensions from the file's metadata (no full decode). */
export function probeVideo(file: Blob): Promise<VideoInfo> {
  return new Promise((resolve, reject) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = (ok: boolean) => {
      const info = { duration: v.duration, width: v.videoWidth, height: v.videoHeight }; // read before the element is reset
      URL.revokeObjectURL(url); v.removeAttribute("src"); v.load();
      if (ok) resolve(info); else reject(new Error("unreadable video"));
    };
    v.preload = "metadata"; v.muted = true; v.playsInline = true;
    v.onloadedmetadata = () => {
      // some recorders write no duration (Infinity) until you seek to the end
      if (Number.isFinite(v.duration)) { done(true); return; }
      v.ontimeupdate = () => { v.ontimeupdate = null; done(Number.isFinite(v.duration)); };
      v.currentTime = 1e9;
    };
    v.onerror = () => done(false);
    v.src = url;
  });
}

/** True when the clip can be shared as-is (≤ 1 min, fits the media store). */
export const fitsStory = (file: Blob, info: VideoInfo) => info.duration <= STORY_VIDEO_SEC + 0.5 && file.size <= MAX_VIDEO_BYTES;

/**
 * Re-encodes a clip in the browser so it fits a story: first `maxSec` seconds, long edge 1920 px (short clips) or 1280 px,
 * bitrate chosen so the result lands under the media-store cap. Plays the source once in real time
 * (frames → canvas → MediaRecorder; sound → WebAudio → the same stream), so it takes as long as the clip.
 */
export async function transcodeVideo(file: Blob, opts: { maxSec?: number; onProgress?: (p: number) => void; signal?: AbortSignal; audioContext?: AudioContext } = {}): Promise<File> {
  const mime = recorderMime();
  if (!mime || !("captureStream" in HTMLCanvasElement.prototype)) throw new Error("transcode unsupported");
  const maxSec = opts.maxSec ?? STORY_VIDEO_SEC;

  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  // muted: silent autoplay is always allowed (an audible one is refused outside a tap in mobile WebViews);
  // the soundtrack is decoded separately below and mixed into the recording instead
  v.src = url; v.playsInline = true; v.preload = "auto"; v.muted = true;
  await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new Error("unreadable video")); });
  const dur = Math.min(Number.isFinite(v.duration) ? v.duration : maxSec, maxSec);

  // spend the size budget where it shows: full HD when the clip is short enough to afford ~5 Mbit/s, else 720p
  // (a starved 1080p encode looks worse than a clean 720p one)
  const budgetBps = (MAX_VIDEO_BYTES * 8 * 0.88) / Math.max(1, dur);
  const edge = budgetBps >= 5_000_000 ? 1920 : 1280;
  const scale = Math.min(1, edge / Math.max(v.videoWidth || 720, v.videoHeight || 1280));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((v.videoWidth || 720) * scale / 2) * 2; canvas.height = Math.round((v.videoHeight || 1280) * scale / 2) * 2;
  const g = canvas.getContext("2d")!;
  const stream = canvas.captureStream(30);

  // audio: decode the soundtrack and play it into the recorded stream (never to the speakers).
  // `audioContext` should be created inside the Share tap so it is allowed to run.
  let ac: AudioContext | null = opts.audioContext ?? null, track: AudioBufferSourceNode | null = null;
  try {
    ac ??= new AudioContext();
    const buf = await ac.decodeAudioData(await file.arrayBuffer());
    const dest = ac.createMediaStreamDestination();
    track = ac.createBufferSource(); track.buffer = buf; track.connect(dest);
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  } catch { track = null; } // no audio track in the file (or undecodable) → silent video

  const audioBps = track ? 96_000 : 0;
  const videoBps = Math.max(600_000, Math.min(8_000_000, Math.floor(budgetBps) - audioBps));
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: videoBps, ...(audioBps ? { audioBitsPerSecond: audioBps } : {}) });
  const parts: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };

  const finished = new Promise<void>((res) => { rec.onstop = () => res(); });
  let raf = 0, stopped = false;
  const stop = () => {
    if (stopped) return; stopped = true;
    cancelAnimationFrame(raf); v.pause();
    if (rec.state !== "inactive") rec.stop();
  };
  const draw = () => {
    g.drawImage(v, 0, 0, canvas.width, canvas.height);
    opts.onProgress?.(Math.min(1, v.currentTime / dur));
    if (v.currentTime >= dur || v.ended) { stop(); return; }
    raf = requestAnimationFrame(draw);
  };
  opts.signal?.addEventListener("abort", stop);
  v.onended = stop;

  try {
    await ac?.resume().catch(() => null);
    g.drawImage(v, 0, 0, canvas.width, canvas.height);
    rec.start(1000);
    await v.play();
    track?.start(0, v.currentTime); // start the soundtrack together with the picture
    raf = requestAnimationFrame(draw);
    await finished;
  } finally {
    stop();
    try { track?.stop(); } catch { /* not started */ }
    stream.getTracks().forEach((t) => t.stop());
    if (!opts.audioContext) void ac?.close();
    URL.revokeObjectURL(url);
  }
  if (opts.signal?.aborted) throw new DOMException("aborted", "AbortError");

  const type = mime.split(";")[0];
  const out = new File(parts, `story.${extFor(mime)}`, { type });
  if (out.size > MAX_VIDEO_BYTES) throw new Error("still too large");
  return out;
}
