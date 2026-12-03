"use client";
import { cn } from "@/lib/utils";
import type { PostMedia } from "@/lib/types";

const fmt = (s: number | null) => (s == null ? "" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);

/** Photos in a tight grid, videos and video notes with native controls, voice messages as a compact player. */
export function MediaGallery({ media, className }: { media: PostMedia[]; className?: string }) {
  if (!media.length) return null;
  const photos = media.filter((m) => m.kind === "photo");
  const rest = media.filter((m) => m.kind !== "photo");
  return (
    <div className={cn("space-y-2", className)}>
      {photos.length > 0 && (
        <div className={cn("grid gap-1 overflow-hidden rounded-xl", photos.length > 1 && "grid-cols-2")}>
          {photos.map((m, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- signed same-origin stream, size unknown ahead of time
            <img key={m.id} src={m.url} alt="" loading="lazy" decoding="async" width={m.width ?? undefined} height={m.height ?? undefined}
              className={cn("w-full bg-muted object-cover", photos.length === 1 ? "max-h-[28rem]" : "aspect-square", photos.length === 3 && i === 0 && "col-span-2 aspect-video")} />
          ))}
        </div>
      )}
      {rest.map((m) => m.kind === "voice" ? (
        <div key={m.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2">
          <audio controls preload="none" src={m.url} className="h-9 min-w-0 flex-1" />
          <span className="text-xs tabular-nums text-muted-foreground">{fmt(m.duration)}</span>
        </div>
      ) : (
        <video key={m.id} controls playsInline preload="metadata" src={m.url}
          className={cn("bg-black", m.kind === "video_note" ? "mx-auto aspect-square w-64 max-w-full rounded-full object-cover" : "max-h-[28rem] w-full rounded-xl")} />
      ))}
    </div>
  );
}
