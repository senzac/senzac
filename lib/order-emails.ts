import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail, siteUrl } from "@/lib/email";
import {
  orderConfirmationEmail,
  paymentApprovedEmail,
  paymentRejectedEmail,
  statusUpdateEmail,
  type OrderEmailData,
} from "@/lib/email-templates";

export async function sendOrderConfirmation(
  email: string | null,
  data: OrderEmailData
) {
  if (!email) return;
  const c = orderConfirmationEmail(data, siteUrl());
  await sendEmail({ to: email, subject: c.subject, html: c.html });
}

export async function notifyOrderStatus(
  orderId: string,
  kind: "payment_approved" | "payment_rejected" | "status",
  note: string
) {
  const admin = createAdminClient();
  const { data: o } = await admin
    .from("orders")
    .select("order_number, customer_name, email, status")
    .eq("id", orderId)
    .maybeSingle();

  if (!o || !o.email) return;

  const base = siteUrl();
  const number = o.order_number as string;
  const name = o.customer_name as string;

  const content =
    kind === "payment_approved"
      ? paymentApprovedEmail(number, name, base)
      : kind === "payment_rejected"
      ? paymentRejectedEmail(number, name, note, base)
      : statusUpdateEmail(number, name, o.status as string, note, base);

  await sendEmail({
    to: o.email as string,
    subject: content.subject,
    html: content.html,
  });
}