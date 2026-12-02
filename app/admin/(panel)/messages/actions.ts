"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/admin";

export type MessageResult = { error?: string; ok?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setMessageRead(
  id: string,
  read: boolean
): Promise<MessageResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  const { supabase } = await requireStaff();

  const { error } = await supabase
    .from("messages")
    .update({ is_read: read })
    .eq("id", id);
  if (error) return { error: "Could not update: " + error.message };

  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function deleteMessage(id: string): Promise<MessageResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  const { supabase } = await requireStaff();

  const { error } = await supabase.from("messages").delete().eq("id", id);
  if (error) return { error: "Could not delete: " + error.message };

  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function saveChatSettings(fd: FormData): Promise<MessageResult> {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") {
    return { error: "Only an admin can change these settings." };
  }

  const enabled = fd.get("enabled") === "on";
  const whatsapp = String(fd.get("whatsapp") ?? "")
    .replace(/[\s-]/g, "")
    .replace(/^\+?88/, "");

  let messenger = String(fd.get("messenger") ?? "").trim();
  messenger = messenger
    .replace(/^https?:\/\//i, "")
    .replace(/^(www\.)?(m\.me|facebook\.com|fb\.com)\//i, "")
    .replace(/[/?#].*$/, "");

  if (whatsapp && !/^01[3-9]\d{8}$/.test(whatsapp)) {
    return { error: "WhatsApp number is not valid (01XXXXXXXXX)." };
  }
  if (messenger && !/^[A-Za-z0-9._-]{3,60}$/.test(messenger)) {
    return { error: "Messenger username is not valid." };
  }

  const { error } = await supabase.from("site_settings").upsert(
    {
      key: "chat",
      value: { enabled, whatsapp, messenger },
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
  if (error) return { error: "Could not save: " + error.message };

  revalidatePath("/admin/messages");
  return { ok: true };
}