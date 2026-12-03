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
 * Re-encodes a clip in the browser so it fits a story: first `maxSec` seconds, long edge ≤ 1280 px,
 * bitrate chosen so the result lands under the media-store cap. Plays the source once in real time
 * (frames → canvas → MediaRecorder; sound → WebAudio → the same stream), so it takes as long as the clip.
 */
export async function transcodeVideo(file: Blob, opts: { maxSec?: number; onProgress?: (p: number) => void; signal?: AbortSignal } = {}): Promise<File> {
  const mime = recorderMime();
  if (!mime || !("captureStream" in HTMLCanvasElement.prototype)) throw new Error("transcode unsupported");
  const maxSec = opts.maxSec ?? STORY_VIDEO_SEC;

  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  v.src = url; v.playsInline = true; v.preload = "auto"; v.crossOrigin = "anonymous";
  await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new Error("unreadable video")); });
  const dur = Math.min(Number.isFinite(v.duration) ? v.duration : maxSec, maxSec);

  const scale = Math.min(1, 1280 / Math.max(v.videoWidth || 720, v.videoHeight || 1280));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((v.videoWidth || 720) * scale / 2) * 2; canvas.height = Math.round((v.videoHeight || 1280) * scale / 2) * 2;
  const g = canvas.getContext("2d")!;
  const stream = canvas.captureStream(30);

  // audio: route the element through WebAudio into the recorded stream (not to the speakers)
  let ac: AudioContext | null = null;
  try {
    ac = new AudioContext();
    const src = ac.createMediaElementSource(v);
    const dest = ac.createMediaStreamDestination();
    src.connect(dest);
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  } catch { ac = null; v.muted = true; }

  const audioBps = ac ? 96_000 : 0;
  const videoBps = Math.max(600_000, Math.min(3_500_000, Math.floor((MAX_VIDEO_BYTES * 8 * 0.88) / Math.max(1, dur)) - audioBps));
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
    await ac?.resume();
    g.drawImage(v, 0, 0, canvas.width, canvas.height);
    rec.start(1000);
    await v.play();
    raf = requestAnimationFrame(draw);
    await finished;
  } finally {
    stop();
    stream.getTracks().forEach((t) => t.stop());
    void ac?.close();
    URL.revokeObjectURL(url);
  }
  if (opts.signal?.aborted) throw new DOMException("aborted", "AbortError");

  const type = mime.split(";")[0];
  const out = new File(parts, `story.${extFor(mime)}`, { type });
  if (out.size > MAX_VIDEO_BYTES) throw new Error("still too large");
  return out;
}
