import { Suspense } from "react";
import { MembersView } from "@/components/community/members-view";

export default function Page() {
  return (
    <Suspense>
      <MembersView />
    </Suspense>
  );
}
