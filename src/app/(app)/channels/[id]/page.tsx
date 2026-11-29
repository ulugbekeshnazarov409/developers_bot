import { ChannelPage } from "@/components/community/channel-page";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ChannelPage id={id} />;
}
