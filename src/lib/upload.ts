import { api } from "@/lib/api";
import type { PostMedia } from "@/lib/types";

/** Keep in step with MAX_BODY / MAX_VIDEO in lib/server/media-upload (host request cap · bot getFile cap). */
export const MAX_UPLOAD_BYTES = 4_400_000;
export const MAX_VIDEO_BYTES = 19_500_000;
const CHUNK = 4_000_000;

export class UploadError extends Error { constructor(public code: "type" | "size", message: string) { super(message); } }

/**
 * Photos are downscaled in the browser (long edge `maxEdge`, JPEG) so gallery shots of any size fit in one request.
 * Returns the pixel size too: photos are stored as Telegram documents (no recompression), which carry no dimensions.
 */
async function shrinkImage(file: File, maxEdge: number): Promise<{ blob: Blob; width: number; height: number }> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return { blob: file, width: 0, height: 0 };
  const scale = Math.min(1, maxEdge / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  // an already-small JPEG (e.g. a rendered story) goes up untouched — no second generation of compression
  if (scale === 1 && file.type === "image/jpeg" && file.size <= MAX_UPLOAD_BYTES) return { blob: file, width: canvas.width, height: canvas.height };
  for (const q of [0.92, 0.85, 0.75, 0.6]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
    if (blob && blob.size <= MAX_UPLOAD_BYTES) return { blob, width: canvas.width, height: canvas.height };
  }
  throw new UploadError("size", "too large");
}

const uploadId = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, "");

/**
 * Uploads a gallery file; resolves with the new (unattached) media item. Photos keep full resolution (up to `maxEdge`).
 * Videos above the host's body cap go up in 4 MB parts and are assembled server-side. `onProgress` gets 0…1.
 */
export async function uploadMedia(file: File, onProgress?: (p: number) => void, opts: { maxEdge?: number } = {}): Promise<PostMedia> {
  const isVideo = file.type.startsWith("video/");
  if (!isVideo && !file.type.startsWith("image/")) throw new UploadError("type", "unsupported");
  if (isVideo && file.size > MAX_VIDEO_BYTES) throw new UploadError("size", "too large");

  if (!isVideo || file.size <= MAX_UPLOAD_BYTES) {
    const form = new FormData();
    if (isVideo) form.set("file", file, file.name);
    else {
      // posts: 2048 px is plenty in the feed; stories ask for 2560 (2K)
      const img = await shrinkImage(file, opts.maxEdge ?? 2048);
      form.set("file", img.blob, file.name.replace(/\.\w+$/, "") + ".jpg");
      if (img.width) { form.set("width", String(img.width)); form.set("height", String(img.height)); }
    }
    onProgress?.(0.1);
    const m = await api<PostMedia>("/media/upload", { method: "POST", body: form });
    onProgress?.(1);
    return m;
  }

  const id = uploadId();
  const parts = Math.ceil(file.size / CHUNK);
  for (let i = 0; i < parts; i++) {
    const form = new FormData();
    form.set("id", id); form.set("index", String(i)); form.set("chunk", file.slice(i * CHUNK, (i + 1) * CHUNK));
    // one retry per part: a flaky mobile connection shouldn't throw away a minute of video
    await api("/media/upload/chunk", { method: "POST", body: form }).catch(() => api("/media/upload/chunk", { method: "POST", body: form }));
    onProgress?.(((i + 1) / parts) * 0.85);
  }
  const m = await api<PostMedia>("/media/upload/complete", { method: "POST", json: { id, parts, name: file.name || "video.mp4", type: file.type } });
  onProgress?.(1);
  return m;
}
