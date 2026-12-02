import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Row placeholder that mirrors list items (leading media + two text lines). */
export function RowSkeleton({ media = "circle", className }: { media?: "circle" | "square" | "none"; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 px-4 py-3", className)}>
      {media !== "none" && <Skeleton className={cn("shrink-0", media === "circle" ? "size-10 rounded-full" : "size-12 rounded-lg")} />}
      <div className="min-w-0 flex-1 space-y-2"><Skeleton className="h-3.5 w-2/5" /><Skeleton className="h-3 w-4/5" /></div>
    </div>
  );
}

/** A list of `RowSkeleton`s with a loading announcement for assistive tech. */
export function ListSkeleton({ rows = 5, media, className }: { rows?: number; media?: "circle" | "square" | "none"; className?: string }) {
  return (
    <div role="status" aria-busy="true" className={cn("divide-y divide-border", className)}>
      {Array.from({ length: rows }, (_, i) => <RowSkeleton key={i} media={media} />)}
    </div>
  );
}
