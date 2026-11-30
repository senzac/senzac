import { getChatConfig } from "@/lib/chat-config";
import MessageWidget from "@/components/MessageWidget";

export default async function ChatDock() {
  const c = await getChatConfig();
  if (!c.enabled) return null;

  return (
    <MessageWidget
      whatsappUrl={c.whatsappUrl}
      messengerUrl={c.messengerUrl}
      phone={c.phone}
    />
  );
}