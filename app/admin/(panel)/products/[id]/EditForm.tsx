"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { optimizeImage } from "@/lib/image-optimize";
import { updateProduct, archiveProduct } from "./actions";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024;

async function uploadImage(original: File, side: string): Promise<string> {
  const file = await optimizeImage(original);
  if (!ALLOWED.includes(file.type)) {
    throw new Error("Only JPG, PNG or WEBP images are allowed.");
  }
  if (file.size > MAX_SIZE) {
    throw new Error("Image must be smaller than 5MB.");
  }
  const ext =
    file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `products/${crypto.randomUUID()}-${side}.${ext}`;

  const supabase = createClient();
  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file, { contentType: file.type, cacheControl: "31536000" });

  if (error) throw new Error("Image upload failed: " + error.message);

  return supabase.storage.from("product-images").getPublicUrl(path).data
    .publicUrl;
}

export type EditProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  discount_price: number | null;
  description: string | null;
  category: string | null;
  keywords: string | null;
  front_image_url: string | null;
  back_image_url: string | null;
  is_active: boolean;
  is_featured: boolean;
};

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

export default function EditForm({ product }: { product: EditProduct }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    setSaved(false);

    try {
      const fd = new FormData(e.currentTarget);
      const frontFile = fd.get("front_image") as File;
      const backFile = fd.get("back_image") as File;

      if (frontFile?.size) {
        fd.set("front_image_url", await uploadImage(frontFile, "front"));
      }
      if (backFile?.size) {
        fd.set("back_image_url", await uploadImage(backFile, "back"));
      }
      fd.delete("front_image");
      fd.delete("back_image");

      const result = await updateProduct(product.id, fd);
      if (result.error) throw new Error(result.error);

      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  async function onArchive() {
    if (!window.confirm("Archive this product? It will be removed from the shop.")) {
      return;
    }
    await archiveProduct(product.id);
  }

  return (
    <form onSubmit={onSubmit} className="max-w-2xl space-y-5">
      <div>
        <label className="mb-1 block text-sm">Product name *</label>
        <input
          name="name"
          required
          defaultValue={product.name}
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm">Slug (URL name)</label>
        <input name="slug" defaultValue={product.slug} className={inputClass} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm">Price (৳) *</label>
          <input
            name="price"
            type="number"
            min="0"
            step="1"
            required
            defaultValue={product.price}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm">Discounted price (৳)</label>
          <input
            name="discount_price"
            type="number"
            min="0"
            step="1"
            defaultValue={product.discount_price ?? ""}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm">Category</label>
          <input
            name="category"
            defaultValue={product.category ?? ""}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm">Search keywords</label>
          <input
            name="keywords"
            defaultValue={product.keywords ?? ""}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm">Description</label>
        <textarea
          name="description"
          rows={5}
          defaultValue={product.description ?? ""}
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm">
            Front image (upload a new one to replace)
          </label>
          {product.front_image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.front_image_url}
              alt="Front"
              className="mb-2 h-32 w-24 object-cover"
            />
          )}
          <input
            name="front_image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm">
            Back image (upload a new one to replace)
          </label>
          {product.back_image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.back_image_url}
              alt="Back"
              className="mb-2 h-32 w-24 object-cover"
            />
          )}
          <input
            name="back_image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="text-sm"
          />
        </div>
      </div>

      <div className="flex gap-6 text-sm">
        <label className="flex items-center gap-2">
          <input
            name="is_active"
            type="checkbox"
            defaultChecked={product.is_active}
          />
          Active (visible in the shop)
        </label>
        <label className="flex items-center gap-2">
          <input
            name="is_featured"
            type="checkbox"
            defaultChecked={product.is_featured}
          />
          Featured (Best Sellers)
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {saved && <p className="text-sm text-green-700">Saved.</p>}

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
        >
          {pending ? "Saving..." : "Save changes"}
        </button>
        <button
          type="button"
          onClick={onArchive}
          className="border border-line px-6 py-2.5 text-sm uppercase tracking-wider text-red-600 hover:bg-white"
        >
          Archive
        </button>
      </div>
    </form>
  );
}