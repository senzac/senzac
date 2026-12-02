"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export type StaffResult = { error?: string; ok?: boolean; message?: string };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createStaff(fd: FormData): Promise<StaffResult> {
  await requireAdmin();

  const name = String(fd.get("name") ?? "").trim().slice(0, 80);
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const role = String(fd.get("role") ?? "staff");

  if (name.length < 2) return { error: "Enter the person's name." };
  if (!EMAIL.test(email)) return { error: "Enter a valid email." };
  if (role !== "staff" && role !== "admin") return { error: "Invalid role." };
  if (password.length < 8 || password.length > 72) {
    return { error: "Password must be 8 to 72 characters." };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });

  let userId = data?.user?.id;
  let existed = false;

  if (error || !userId) {
    // Account age theke thakle, shudhu role dao
    if (error && /already|registered|exists/i.test(error.message)) {
      const { data: list } = await admin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      const found = list?.users.find((u) => u.email?.toLowerCase() === email);
      if (!found) return { error: "Could not find that account." };
      userId = found.id;
      existed = true;
    } else {
      return { error: "Could not create the account: " + (error?.message ?? "") };
    }
  }

  const { error: roleError } = await admin
    .from("profiles")
    .upsert(
      existed
        ? { id: userId, role }
        : { id: userId, role, full_name: name },
      { onConflict: "id" }
    );
  if (roleError) return { error: "Could not set the role: " + roleError.message };

  revalidatePath("/admin/staff");
  return {
    ok: true,
    message: existed
      ? "This email already had an account. Access was granted. They log in with their existing password."
      : "Account created. Share the email and password with them (they can log in at /admin/login).",
  };
}

export async function setStaffRole(
  id: string,
  role: "staff" | "admin" | "customer"
): Promise<StaffResult> {
  if (!UUID.test(id)) return { error: "Invalid ID." };
  if (!["staff", "admin", "customer"].includes(role)) {
    return { error: "Invalid role." };
  }

  const { user } = await requireAdmin();
  if (id === user.id) return { error: "You cannot change your own role." };

  const admin = createAdminClient();

  // Shesh admin-ke komiye felte debo na
  if (role !== "admin") {
    const { count } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin")
      .neq("id", id);
    if ((count ?? 0) < 1) return { error: "There must be at least one admin." };
  }

  const { error } = await admin.from("profiles").update({ role }).eq("id", id);
  if (error) return { error: "Could not update: " + error.message };

  revalidatePath("/admin/staff");
  return { ok: true };
}