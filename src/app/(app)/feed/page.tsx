import { Suspense } from "react";
import { FeedView } from "@/components/community/feed-view";

export default function Page() {
  return (
    <Suspense>
      <FeedView />
    </Suspense>
  );
}
