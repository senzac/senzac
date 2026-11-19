"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/phone";
import { allow, clientIp, isLimited, recordHit } from "@/lib/rate-limit";

export type AuthResult = {
  error?: string;
  ok?: boolean;
  message?: string;
  next?: string;
};

const TOO_MANY = "Too many attempts. Please try again in a few minutes.";

function safeNext(v: unknown) {
  const s = String(v ?? "");
  if (s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\")) return s;
  return "/account";
}

async function siteOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : "http://localhost:3000";
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function signIn(fd: FormData): Promise<AuthResult> {
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const next = safeNext(fd.get("next"));

  if (!EMAIL.test(email) || !password) {
    return { error: "Please enter your email and password." };
  }

  const ip = await clientIp();
  const emailKey = email.toLowerCase();
  if (
    (await isLimited("login_ip", ip, 15, 600)) ||
    (await isLimited("login_email", emailKey, 8, 900))
  ) {
    return { error: TOO_MANY };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    await recordHit("login_ip", ip);
    await recordHit("login_email", emailKey);
    if (error.message.toLowerCase().includes("not confirmed")) {
      return { error: "Please confirm your email first. Check your inbox." };
    }
    return { error: "Email or password is incorrect." };
  }
  return { ok: true, next };
}

export async function signUp(fd: FormData): Promise<AuthResult> {
  const fullName = String(fd.get("full_name") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim();
  const phoneRaw = String(fd.get("phone") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");

  if (fullName.length < 2 || fullName.length > 80) {
    return { error: "Please enter your full name." };
  }
  if (!EMAIL.test(email) || email.length > 120) {
    return { error: "Please enter a valid email address." };
  }
  let phone = "";
  if (phoneRaw) {
    phone = normalizePhone(phoneRaw);
    if (!/^01[3-9]\d{8}$/.test(phone)) {
      return { error: "Please enter a valid mobile number (01XXXXXXXXX)." };
    }
  }
  if (password.length < 8 || password.length > 72) {
    return { error: "Password must be 8 to 72 characters." };
  }
  if (password !== confirm) return { error: "Passwords do not match." };

  if (!(await allow("signup", await clientIp(), 5, 3600))) {
    return { error: TOO_MANY };
  }

  const supabase = await createClient();
  const origin = await siteOrigin();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, phone },
      emailRedirectTo: `${origin}/auth/callback?next=/account`,
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already")) {
      return { error: "An account with this email already exists." };
    }
    return { error: "Could not create your account. Please try again." };
  }

  if (data.session) return { ok: true, next: "/account" };

  return {
    ok: true,
    message: "Account created. Please check your email to confirm your account.",
  };
}

export async function signInWithGoogle(next: string) {
  const supabase = await createClient();
  const origin = await siteOrigin();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext(next))}`,
    },
  });

  if (error || !data.url) {
    redirect("/account/login?error=auth");
  }
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

export async function requestPasswordReset(fd: FormData): Promise<AuthResult> {
  const email = String(fd.get("email") ?? "").trim();
  if (!EMAIL.test(email)) return { error: "Please enter a valid email address." };

  if (!(await allow("reset", await clientIp(), 5, 3600))) {
    return { error: TOO_MANY };
  }

  const supabase = await createClient();
  const origin = await siteOrigin();

  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/account/reset-password`,
  });

  // Email ache kina bujhte dewa hobe na
  return {
    ok: true,
    message: "If an account exists for this email, we have sent a reset link.",
  };
}

export async function updatePassword(fd: FormData): Promise<AuthResult> {
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");

  if (password.length < 8 || password.length > 72) {
    return { error: "Password must be 8 to 72 characters." };
  }
  if (password !== confirm) return { error: "Passwords do not match." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your reset link has expired. Please request a new one." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Could not update your password. Please try again." };

  return { ok: true, message: "Password updated.", next: "/account" };
}

export async function updateProfile(fd: FormData): Promise<AuthResult> {
  const fullName = String(fd.get("full_name") ?? "").trim();
  const phoneRaw = String(fd.get("phone") ?? "").trim();

  if (fullName.length < 2 || fullName.length > 80) {
    return { error: "Please enter your full name." };
  }
  let phone: string | null = null;
  if (phoneRaw) {
    phone = normalizePhone(phoneRaw);
    if (!/^01[3-9]\d{8}$/.test(phone)) {
      return { error: "Please enter a valid mobile number (01XXXXXXXXX)." };
    }
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please log in again." };

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, phone })
    .eq("id", user.id);

  if (error) return { error: "Could not save your profile." };
  return { ok: true, message: "Profile saved." };
}