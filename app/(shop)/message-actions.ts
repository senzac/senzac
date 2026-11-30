"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { allow, clientIp } from "@/lib/rate-limit";
import { normalizePhone } from "@/lib/phone";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendMessage(input: {
  name: string;
  contact: string;
  message: string;
  website?: string;
}): Promise<{ ok?: boolean; error?: string }> {
  // Bot dhorar jonno lukano field
  if (input.website) return { ok: true };

  const name = String(input.name ?? "").trim();
  const message = String(input.message ?? "").trim();
  const contactRaw = String(input.contact ?? "").trim();

  let contact = "";
  if (EMAIL.test(contactRaw) && contactRaw.length <= 120) {
    contact = contactRaw.toLowerCase();
  } else {
    const phone = normalizePhone(contactRaw);
    if (/^01[3-9]\d{8}$/.test(phone)) contact = phone;
  }

  if (name.length < 2 || name.length > 60) {
    return { error: "Please enter your name." };
  }
  if (!contact) {
    return { error: "Please enter a valid phone number or email." };
  }
  if (message.length < 5 || message.length > 600) {
    return { error: "Please write a message (5 to 600 characters)." };
  }

  if (!(await allow("message", await clientIp(), 5, 3600))) {
    return { error: "Too many messages. Please try again later." };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("messages")
    .insert({ name, contact, message });

  if (error) return { error: "Could not send your message. Please try again." };
  return { ok: true };
}