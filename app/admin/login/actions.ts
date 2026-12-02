"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { clientIp, isLimited, recordHit } from "@/lib/rate-limit";

type LoginState = { error?: string } | undefined;

export async function adminLogin(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Please enter your email and password." };
  }

  const ip = await clientIp();
  const emailKey = email.toLowerCase();

  if (
    (await isLimited("admin_login_ip", ip, 15, 600)) ||
    (await isLimited("admin_login_email", emailKey, 8, 900))
  ) {
    return { error: "Too many attempts. Please try again in a few minutes." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    await recordHit("admin_login_ip", ip);
    await recordHit("admin_login_email", emailKey);
    return { error: "Email or password is incorrect." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  const role = profile?.role;
  if (role !== "admin" && role !== "staff") {
    await supabase.auth.signOut();
    return { error: "This account does not have admin access." };
  }

  redirect(role === "admin" ? "/admin" : "/admin/orders");
}

export async function adminLogout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}