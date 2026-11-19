import { Suspense } from "react";
import { connection } from "next/server";
import { requireUser } from "@/lib/customer";
import AccountNav from "@/components/AccountNav";
import ProfileForm from "./ProfileForm";

async function Content() {
  await connection();
  const { supabase, user } = await requireUser("/account");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-8 font-brand text-4xl font-semibold uppercase tracking-[0.15em]">
        My account
      </h1>
      <AccountNav active="profile" />
      <ProfileForm
        email={user.email ?? ""}
        fullName={(profile?.full_name as string | null) ?? ""}
        phone={(profile?.phone as string | null) ?? ""}
      />
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="h-96" />}>
      <Content />
    </Suspense>
  );
}