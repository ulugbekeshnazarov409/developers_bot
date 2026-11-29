import { DeveloperProfile } from "@/components/community/developer-profile";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DeveloperProfile id={id} />;
}
