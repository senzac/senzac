import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import StaffManager, { type StaffRow } from "./StaffManager";

export default async function StaffPage() {
  await connection();

  const { supabase, user } = await requireAdmin();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, role, created_at")
    .in("role", ["admin", "staff"])
    .order("created_at", { ascending: true });

  const admin = createAdminClient();
  const { data: list } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  const byId = new Map((list?.users ?? []).map((u) => [u.id, u]));

  const rows: StaffRow[] = (profiles ?? []).map((p) => {
    const u = byId.get(p.id as string);
    return {
      id: p.id as string,
      name: (p.full_name as string | null) ?? "",
      email: u?.email ?? "(unknown)",
      role: p.role as "admin" | "staff",
      lastSignIn: u?.last_sign_in_at ?? null,
    };
  });

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Staff accounts</h1>
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Tomar team-er jonno login banao. <strong>Staff</strong> shudhu Orders,
        Customers, Messages ar Inventory-te kaj korte pare (courier-e pathano,
        invoice print, status change shoho). Product, price, payment, settings,
        order delete ar sales dashboard dekhte pare na. <strong>Admin</strong>{" "}
        shob kichu korte pare.
      </p>
      <StaffManager rows={rows} myId={user.id} />
    </div>
  );
}