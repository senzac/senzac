import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function load() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/admin/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  return {
    supabase,
    user,
    role: (profile?.role as string | undefined) ?? "customer",
  };
}

// Admin ba Staff duijon-i
export async function requireStaff() {
  const ctx = await load();
  if (ctx.role !== "admin" && ctx.role !== "staff") redirect("/admin/login");
  return ctx;
}

// Shudhu Admin
export async function requireAdmin() {
  const ctx = await load();
  if (ctx.role !== "admin") redirect("/admin/login");
  return ctx;
}