export const STATUS_LABELS: Record<string, string> = {
  order_placed: "Order Placed",
  payment_verification: "Payment Verification",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  payment_rejected: "Payment Rejected",
  returned: "Returned",
};

export const PAYMENT_LABELS: Record<string, string> = {
  pending_verification: "Verification pending",
  paid: "Paid",
  rejected: "Rejected",
  unpaid_cod: "Collect on delivery",
  refunded: "Refunded",
};

export const METHOD_LABELS: Record<string, string> = {
  bkash: "bKash",
  nagad: "Nagad",
  cod: "Cash on Delivery",
};