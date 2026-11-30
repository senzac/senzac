import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parsePaymentSettings } from "@/lib/payment-settings";
import TrackEvent from "@/components/TrackEvent";
import CheckoutForm from "./CheckoutForm";

async function CheckoutContent() {
  await connection();

  const supabase = await createClient();
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "payment")
    .maybeSingle();

  return (
    <>
      <TrackEvent event="initiate_checkout" />
      <CheckoutForm payment={parsePaymentSettings(data?.value)} />
    </>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="skeleton mx-auto my-10 h-96 max-w-6xl" />}>
      <CheckoutContent />
    </Suspense>
  );
}