import CartView from "./CartView";
import PaymentBadges from "@/components/PaymentBadges";

export default function CartPage() {
  return (
    <>
      <CartView />
      <div className="mx-auto max-w-6xl px-4 pb-12 md:px-8">
        <PaymentBadges label="We accept" />
      </div>
    </>
  );
}