import { Onboarding } from "@/components/onboarding/onboarding";
import { Guard } from "@/components/guard";

export default function Page() {
  return <Guard mode="onboarding"><Onboarding /></Guard>;
}
