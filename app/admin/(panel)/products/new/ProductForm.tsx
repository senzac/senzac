"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { optimizeImage } from "@/lib/image-optimize";
import { createProduct } from "./actions";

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

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

export default function ProductForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);

    try {
      const fd = new FormData(e.currentTarget);
      const frontFile = fd.get("front_image") as File;
      const backFile = fd.get("back_image") as File;

      if (!frontFile?.size || !backFile?.size) {
        throw new Error("Please add both a front and a back image.");
      }

      const [frontUrl, backUrl] = await Promise.all([
        uploadImage(frontFile, "front"),
        uploadImage(backFile, "back"),
      ]);

      fd.delete("front_image");
      fd.delete("back_image");
      fd.set("front_image_url", frontUrl);
      fd.set("back_image_url", backUrl);

      const result = await createProduct(fd);
      if (result.error) throw new Error(result.error);

      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-2xl space-y-5">
      <div>
        <label className="mb-1 block text-sm">Product name *</label>
        <input name="name" required className={inputClass} />
      </div>

      <div>
        <label className="mb-1 block text-sm">
          Slug (URL name, generated from the name if left empty)
        </label>
        <input name="slug" placeholder="gaming-black-tee" className={inputClass} />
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
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm">Category</label>
          <input
            name="category"
            placeholder="T-shirt"
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm">Search keywords</label>
          <input
            name="keywords"
            placeholder="gaming, anime, black"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm">Description</label>
        <textarea name="description" rows={5} className={inputClass} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm">Front image *</label>
          <input
            name="front_image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            className="text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm">Back image *</label>
          <input
            name="back_image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            className="text-sm"
          />
        </div>
      </div>

      <div className="flex gap-6 text-sm">
        <label className="flex items-center gap-2">
          <input name="is_active" type="checkbox" defaultChecked />
          Active (visible in the shop)
        </label>
        <label className="flex items-center gap-2">
          <input name="is_featured" type="checkbox" />
          Featured (Best Sellers)
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save product"}
      </button>
    </form>
  );
}