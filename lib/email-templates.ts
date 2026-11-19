import { STATUS_LABELS, METHOD_LABELS } from "@/lib/order-status";

export function esc(s: unknown) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function tk(n: number) {
  return "Tk " + Number(n).toLocaleString("en-US");
}

function para(html: string) {
  return `<p style="margin:0 0 14px;font-size:14px;line-height:22px;">${html}</p>`;
}

function button(href: string, label: string) {
  return `<p style="margin:24px 0 0;"><a href="${esc(href)}" style="display:inline-block;background:#0a0a0a;color:#ffffff;text-decoration:none;padding:12px 28px;font-size:13px;letter-spacing:2px;text-transform:uppercase;">${esc(label)}</a></p>`;
}

export function layout(heading: string, inner: string, baseUrl: string) {
  return `<!doctype html>
<html>
<body style="margin:0;background:#fafafa;font-family:Arial,Helvetica,sans-serif;color:#0a0a0a;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fafafa;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e5e5;">
<tr><td style="padding:24px 28px;border-bottom:1px solid #e5e5e5;font-size:22px;letter-spacing:4px;font-weight:bold;">SENZAC</td></tr>
<tr><td style="padding:28px;">
<h1 style="margin:0 0 16px;font-size:20px;">${esc(heading)}</h1>
${inner}
</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #e5e5e5;font-size:12px;color:#6b6b6b;">SENZAC - Premium streetwear from Bangladesh<br><a href="${esc(baseUrl)}" style="color:#6b6b6b;">${esc(baseUrl)}</a></td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export type EmailContent = { subject: string; html: string };

export type OrderEmailData = {
  orderNumber: string;
  name: string;
  paymentMethod: string;
  transactionId: string | null;
  items: {
    name: string;
    size: string;
    color: string;
    quantity: number;
    unitPrice: number;
  }[];
  subtotal: number;
  bundleDiscount: number;
  couponDiscount: number;
  deliveryCharge: number;
  total: number;
  address: string;
  area: string;
  district: string;
};

export function orderConfirmationEmail(
  d: OrderEmailData,
  baseUrl: string
): EmailContent {
  const rows = d.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #eeeeee;font-size:14px;">${esc(i.name)}<br><span style="color:#6b6b6b;font-size:12px;">${esc(i.color)} / ${esc(i.size)} x ${i.quantity}</span></td><td align="right" style="padding:8px 0;border-bottom:1px solid #eeeeee;font-size:14px;">${tk(i.unitPrice * i.quantity)}</td></tr>`
    )
    .join("");

  const totals = [
    ["Subtotal", tk(d.subtotal)],
    d.bundleDiscount > 0 ? ["Bundle discount", "-" + tk(d.bundleDiscount)] : null,
    d.couponDiscount > 0 ? ["Coupon", "-" + tk(d.couponDiscount)] : null,
    ["Delivery", tk(d.deliveryCharge)],
  ]
    .filter((r): r is string[] => r !== null)
    .map(
      (r) =>
        `<tr><td style="padding:4px 0;font-size:14px;">${esc(r[0])}</td><td align="right" style="padding:4px 0;font-size:14px;">${esc(r[1])}</td></tr>`
    )
    .join("");

  const payNote =
    d.paymentMethod === "cod"
      ? `Please pay <b>${tk(d.total)}</b> in cash when your order is delivered.`
      : `We received your ${esc(METHOD_LABELS[d.paymentMethod] ?? d.paymentMethod)} Transaction ID <b>${esc(d.transactionId)}</b>. Your order will be confirmed after we verify the payment.`;

  const html = layout(
    "Thank you for your order",
    `${para(`Hi ${esc(d.name)}, we have received your order <b>${esc(d.orderNumber)}</b>.`)}
${para(payNote)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;">${rows}</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${totals}
<tr><td style="padding:10px 0 0;font-size:16px;font-weight:bold;border-top:1px solid #0a0a0a;">Total</td><td align="right" style="padding:10px 0 0;font-size:16px;font-weight:bold;border-top:1px solid #0a0a0a;">${tk(d.total)}</td></tr>
</table>
<p style="margin:18px 0 0;font-size:13px;color:#6b6b6b;">Delivering to: ${esc(d.address)}, ${esc(d.area)}, ${esc(d.district)}</p>
${para("")}
${para("To track your order, use your Order ID and the phone number you used at checkout.")}
${button(`${baseUrl}/track-order?o=${d.orderNumber}`, "Track order")}`,
    baseUrl
  );

  return { subject: `Order confirmation ${d.orderNumber}`, html };
}

export function paymentApprovedEmail(
  orderNumber: string,
  name: string,
  baseUrl: string
): EmailContent {
  return {
    subject: `Payment confirmed for order ${orderNumber}`,
    html: layout(
      "Payment confirmed",
      `${para(`Hi ${esc(name)}, we have verified your payment for order <b>${esc(orderNumber)}</b>. Your order is now confirmed and we will start preparing it.`)}
${button(`${baseUrl}/track-order?o=${orderNumber}`, "Track order")}`,
      baseUrl
    ),
  };
}

export function paymentRejectedEmail(
  orderNumber: string,
  name: string,
  note: string,
  baseUrl: string
): EmailContent {
  return {
    subject: `Payment could not be verified for order ${orderNumber}`,
    html: layout(
      "We could not verify your payment",
      `${para(`Hi ${esc(name)}, we could not verify the payment for order <b>${esc(orderNumber)}</b>.`)}
${note ? para(`Reason: ${esc(note)}`) : ""}
${para("The items in this order have been released. If you already paid, please contact us with your Transaction ID, or place a new order.")}
${button(`${baseUrl}/shop`, "Continue shopping")}`,
      baseUrl
    ),
  };
}

const STATUS_MESSAGES: Record<string, string> = {
  confirmed: "Your order is confirmed.",
  processing: "We are preparing your order.",
  shipped: "Your order has been shipped.",
  out_for_delivery:
    "Your order is out for delivery. Please keep your phone nearby.",
  delivered:
    "Your order has been delivered. Thank you for shopping with SENZAC!",
  cancelled: "Your order has been cancelled.",
  returned: "Your order has been marked as returned.",
};

export function statusUpdateEmail(
  orderNumber: string,
  name: string,
  status: string,
  note: string,
  baseUrl: string
): EmailContent {
  const label = STATUS_LABELS[status] ?? status;
  return {
    subject: `Your order ${orderNumber}: ${label}`,
    html: layout(
      label,
      `${para(`Hi ${esc(name)}, here is an update on order <b>${esc(orderNumber)}</b>.`)}
${para(esc(STATUS_MESSAGES[status] ?? `Status: ${label}`))}
${note ? para(`Note: ${esc(note)}`) : ""}
${button(`${baseUrl}/track-order?o=${orderNumber}`, "Track order")}`,
      baseUrl
    ),
  };
}

export function backInStockEmail(
  productName: string,
  variantLabel: string,
  slug: string,
  baseUrl: string
): EmailContent {
  return {
    subject: `Back in stock: ${productName}`,
    html: layout(
      "Back in stock",
      `${para(`Good news! <b>${esc(productName)}</b> (${esc(variantLabel)}) is available again.`)}
${para("Popular sizes sell out fast, so grab yours soon.")}
${button(`${baseUrl}/products/${slug}`, "Shop now")}`,
      baseUrl
    ),
  };
}