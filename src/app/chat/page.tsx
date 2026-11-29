import { ChatView } from "@/components/chat/chat-view";
import { Guard } from "@/components/guard";

export default function Page() {
  return <Guard mode="app"><ChatView /></Guard>;
}
