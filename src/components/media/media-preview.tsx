import { Image as ImageIcon, Mic, Play, Video } from "@/components/icons";
import type { PostMedia } from "@/lib/types";

/** Feed-card teaser: the first photo as a cover (with a count), or type chips for video/voice. The full set opens in the post. */
export function MediaPreview({ media }: { media: PostMedia[] }) {
  const cover = media.find((m) => m.kind === "photo");
  const videos = media.filter((m) => m.kind === "video" || m.kind === "video_note").length;
  const voices = media.filter((m) => m.kind === "voice").length;
  return (
    <div className="mt-2.5 space-y-2">
      {cover && (
        <div className="relative overflow-hidden rounded-xl bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element -- signed same-origin stream */}
          <img src={cover.url} alt="" loading="lazy" decoding="async" className="max-h-72 w-full object-cover" />
          {media.length > 1 && <span className="absolute bottom-2 right-2 rounded-full bg-background/85 px-2 py-0.5 text-xs font-medium tabular-nums">+{media.length - 1}</span>}
        </div>
      )}
      {(videos > 0 || voices > 0 || (!cover && media.length === 0)) && (
        <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
          {videos > 0 && <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5"><Video className="size-3.5" />{videos}<Play className="size-3" /></span>}
          {voices > 0 && <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5"><Mic className="size-3.5" />{voices}</span>}
          {!cover && videos + voices === 0 && <ImageIcon className="size-3.5" />}
        </div>
      )}
    </div>
  );
}
