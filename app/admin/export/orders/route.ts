import { createClient } from "@/lib/supabase/server";

// Excel-e formula hishebe cholbe na, tai = + - @ diye shuru hole ' boshai
function cell(v: unknown) {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

function dhaka(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "short",
    timeStyle: "short",
  });
}

export async function GET(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin" && profile?.role !== "staff") {
    return new Response("Forbidden", { status: 403 });
  }

  const status = new URL(request.url).searchParams.get("status") ?? "";

  let q = supabase
    .from("orders")
    .select(
      "id, order_number, created_at, customer_name, phone, email, address, area, district, subtotal, bundle_discount, coupon_code, coupon_discount, delivery_charge, total, payment_method, payment_status, transaction_id, status"
    )
    .order("created_at", { ascending: false })
    .limit(1000);
  if (/^[a-z_]+$/.test(status)) q = q.eq("status", status);

  const { data: orders } = await q;
  const list = orders ?? [];

  // Item-gulo chhoto chhoto bhag-e anchi (database 1000 row-er beshi dey na)
  const itemMap = new Map<string, string[]>();
  for (let i = 0; i < list.length; i += 200) {
    const ids = list.slice(i, i + 200).map((o) => o.id as string);
    const { data: items } = await supabase
      .from("order_items")
      .select("order_id, product_name, size, color, quantity")
      .in("order_id", ids);
    for (const it of items ?? []) {
      const arr = itemMap.get(it.order_id as string) ?? [];
      arr.push(`${it.product_name} (${it.color}/${it.size}) x${it.quantity}`);
      itemMap.set(it.order_id as string, arr);
    }
  }

  const head = [
    "Order",
    "Date",
    "Customer",
    "Phone",
    "Email",
    "Address",
    "Area",
    "District",
    "Items",
    "Subtotal",
    "Bundle discount",
    "Coupon",
    "Coupon discount",
    "Delivery",
    "Total",
    "Payment method",
    "Payment status",
    "Transaction ID",
    "Status",
  ];

  const rows = list.map((o) =>
    [
      o.order_number,
      dhaka(o.created_at as string),
      o.customer_name,
      o.phone,
      o.email,
      o.address,
      o.area,
      o.district,
      (itemMap.get(o.id as string) ?? []).join("; "),
      o.subtotal,
      o.bundle_discount,
      o.coupon_code,
      o.coupon_discount,
      o.delivery_charge,
      o.total,
      o.payment_method,
      o.payment_status,
      o.transaction_id,
      o.status,
    ]
      .map(cell)
      .join(",")
  );

  // BOM: Excel-e Bangla naam thik moto dekhabe
  const csv = "\uFEFF" + [head.map(cell).join(","), ...rows].join("\r\n");
  const day = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="senzac-orders-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}