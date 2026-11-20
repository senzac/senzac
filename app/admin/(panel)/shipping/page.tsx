import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import ShippingForm from "./ShippingForm";

const ORDER = ["dhaka_metro", "dhaka_district", "rest_of_bd"];

export default async function ShippingPage() {
  await connection();

  const supabase = await createClient();
  const { data } = await supabase
    .from("delivery_zones")
    .select("id, code, name, charge, is_active");

  const zones = (data ?? [])
    .map((z) => ({
      id: z.id as string,
      code: z.code as string,
      name: z.name as string,
      charge: Number(z.charge),
      is_active: z.is_active as boolean,
    }))
    .sort((a, b) => {
      const ia = ORDER.indexOf(a.code);
      const ib = ORDER.indexOf(b.code);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Delivery charge</h1>
      <p className="mb-6 text-sm text-muted">
        Change the charge for each of the 3 delivery zones here. At checkout, the
        right charge is applied automatically based on the customer's address.
      </p>
      <ShippingForm zones={zones} />
    </div>
  );
}