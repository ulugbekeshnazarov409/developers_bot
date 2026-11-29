import { Suspense } from "react";
import { ChannelsView } from "@/components/community/channels-view";

export default function Page() {
  return (
    <Suspense>
      <ChannelsView />
    </Suspense>
  );
}
