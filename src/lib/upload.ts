import { api } from "@/lib/api";
import type { PostMedia } from "@/lib/types";

/** Keep in step with MAX_UPLOAD in api/media/upload (request-body cap of the host). */
export const MAX_UPLOAD_BYTES = 4_400_000;
export class UploadError extends Error { constructor(public code: "type" | "size", message: string) { super(message); } }

/** Photos are downscaled in the browser (long edge 1600 px, JPEG) so gallery shots of any size fit; videos must already be small enough. */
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

/** Uploads a gallery file; resolves with the new (unattached) media item. */
export async function uploadMedia(file: File): Promise<PostMedia> {
  const isVideo = file.type.startsWith("video/");
  if (!isVideo && !file.type.startsWith("image/")) throw new UploadError("type", "unsupported");
  if (isVideo && file.size > MAX_UPLOAD_BYTES) throw new UploadError("size", "too large");
  const blob = isVideo ? file : await shrinkImage(file);
  const form = new FormData();
  form.set("file", blob, isVideo ? file.name : file.name.replace(/\.\w+$/, "") + ".jpg");
  return api<PostMedia>("/media/upload", { method: "POST", body: form });
}
