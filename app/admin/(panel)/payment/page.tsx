import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parsePaymentSettings } from "@/lib/payment-settings";
import PaymentForm from "./PaymentForm";

export default async function PaymentSettingsPage() {
  await connection();

  const supabase = await createClient();
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "payment")
    .maybeSingle();

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Payment settings</h1>
      <p className="mb-6 text-sm text-muted">
        bKash/Nagad number customer checkout-e dekhbe. Customer Transaction ID
        dile order &quot;Payment Verification&quot; hishebe ashbe. Apni
        verify kore approve korle tobei order confirm hobe.
      </p>
      <PaymentForm settings={parsePaymentSettings(data?.value)} />
    </div>
  );
}