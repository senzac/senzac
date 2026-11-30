import { cacheLife } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import {
  parseChatSettings,
  whatsappUrl,
  messengerUrl,
} from "@/lib/chat-types";

export type ChatConfig = {
  enabled: boolean;
  whatsappUrl: string;
  messengerUrl: string;
  phone: string;
};

export async function getChatConfig(): Promise<ChatConfig> {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicClient();
  const { data } = await supabase
    .from("site_settings")
    .select("key, value")
    .in("key", ["chat", "site"]);

  const chat = parseChatSettings(data?.find((r) => r.key === "chat")?.value);
  const site = data?.find((r) => r.key === "site")?.value as
    | { contact?: { phone?: unknown } }
    | undefined;

  const phoneRaw =
    typeof site?.contact?.phone === "string"
      ? site.contact.phone.replace(/[^\d+]/g, "")
      : "";

  return {
    enabled: chat.enabled,
    whatsappUrl: whatsappUrl(chat.whatsapp),
    messengerUrl: messengerUrl(chat.messenger),
    phone: phoneRaw.slice(0, 20),
  };
}