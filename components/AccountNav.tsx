import Link from "next/link";
import LogoutButton from "@/components/LogoutButton";

const tabs = [
  { id: "profile", href: "/account", label: "Profile" },
  { id: "orders", href: "/account/orders", label: "Orders" },
  { id: "wishlist", href: "/wishlist", label: "Wishlist" },
];

export default function AccountNav({ active }: { active: string }) {
  return (
    <nav className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
      <div className="flex gap-6 text-sm uppercase tracking-wider">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={t.href}
            className={
              t.id === active ? "font-semibold underline" : "hover:opacity-60"
            }
          >
            {t.label}
          </Link>
        ))}
      </div>
      <LogoutButton />
    </nav>
  );
}