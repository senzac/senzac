import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parseChatSettings } from "@/lib/chat-types";
import MessagesManager, { type MessageRow } from "./MessagesManager";

export default async function MessagesPage() {
  await connection();

  const supabase = await createClient();

  const [messages, chat] = await Promise.all([
    supabase
      .from("messages")
      .select("id, name, contact, message, is_read, created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "chat")
      .maybeSingle(),
  ]);

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Messages</h1>
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Website-er message button theke customer-er message ekhane ashbe.
        Unread message-er pashe kalo dot thake. Reply korte WhatsApp ba email
        button chapo.
      </p>
      <MessagesManager
        messages={(messages.data ?? []) as MessageRow[]}
        chat={parseChatSettings(chat.data?.value)}
      />
    </div>
  );
}