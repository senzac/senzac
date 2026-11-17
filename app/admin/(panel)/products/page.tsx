import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function AdminProducts() {
  await connection();

  const supabase = await createClient();
  const { data: products } = await supabase
    .from("products")
    .select(
      "id, name, slug, price, discount_price, is_active, is_featured, front_image_url"
    )
    .eq("is_archived", false)
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Products</h1>
        <Link
          href="/admin/products/new"
          className="bg-foreground px-4 py-2 text-sm uppercase tracking-wider text-background"
        >
          Add product
        </Link>
      </div>

      {!products || products.length === 0 ? (
        <p className="text-sm text-muted">Ekhono kono product nei.</p>
      ) : (
        <div className="overflow-x-auto border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Image</th>
                <th className="p-3">Name</th>
                <th className="p-3">Price</th>
                <th className="p-3">Status</th>
                <th className="p-3">Featured</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-line last:border-0">
                  <td className="p-3">
                    {p.front_image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.front_image_url}
                        alt=""
                        className="h-14 w-11 object-cover"
                      />
                    ) : (
                      <div className="h-14 w-11 bg-line" />
                    )}
                  </td>
                  <td className="p-3 font-medium">{p.name}</td>
                  <td className="p-3">
                    Tk {p.price}
                    {p.discount_price !== null && (
                      <span className="ml-2 text-muted">
                        (offer Tk {p.discount_price})
                      </span>
                    )}
                  </td>
                  <td className="p-3">{p.is_active ? "Active" : "Hidden"}</td>
                  <td className="p-3">{p.is_featured ? "Yes" : "No"}</td>
                  <td className="p-3 text-right">
                    <Link
                      href={`/admin/products/${p.id}`}
                      className="underline hover:opacity-60"
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}