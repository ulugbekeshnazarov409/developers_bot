import { Suspense } from "react";
import { DevelopersView } from "@/components/community/developers-view";

export default function Page() {
  return (
    <Suspense>
      <DevelopersView />
    </Suspense>
  );
}
