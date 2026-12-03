import { api } from "@/lib/api";
import type { PostMedia } from "@/lib/types";

/** Keep in step with MAX_BODY / MAX_VIDEO in lib/server/media-upload (host request cap · bot getFile cap). */
export const MAX_UPLOAD_BYTES = 4_400_000;
export const MAX_VIDEO_BYTES = 19_500_000;
const CHUNK = 4_000_000;

export class UploadError extends Error { constructor(public code: "type" | "size", message: string) { super(message); } }

/** Photos are downscaled in the browser (long edge 1600 px, JPEG) so gallery shots of any size fit in one request. */
async function shrinkImage(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  for (const q of [0.85, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
    if (blob && blob.size <= MAX_UPLOAD_BYTES) return blob;
  }
  throw new UploadError("size", "too large");
}

const uploadId = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, "");

/**
 * Uploads a gallery file; resolves with the new (unattached) media item.
 * Videos above the host's body cap go up in 4 MB parts and are assembled server-side. `onProgress` gets 0…1.
 */
export async function uploadMedia(file: File, onProgress?: (p: number) => void): Promise<PostMedia> {
  const isVideo = file.type.startsWith("video/");
  if (!isVideo && !file.type.startsWith("image/")) throw new UploadError("type", "unsupported");
  if (isVideo && file.size > MAX_VIDEO_BYTES) throw new UploadError("size", "too large");

  if (!isVideo || file.size <= MAX_UPLOAD_BYTES) {
    const blob = isVideo ? file : await shrinkImage(file);
    const form = new FormData();
    form.set("file", blob, isVideo ? file.name : file.name.replace(/\.\w+$/, "") + ".jpg");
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
