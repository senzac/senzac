"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { optimizeImage } from "@/lib/image-optimize";
import { setColorImages, clearColorImages } from "./color-image-actions";

export type ColorImageItem = {
  color: string;
  front: string | null;
  back: string | null;
};

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024;

async function upload(original: File): Promise<string> {
  const file = await optimizeImage(original);
  if (!ALLOWED.includes(file.type)) {
    throw new Error("Only JPG, PNG or WEBP images are allowed.");
  }
  if (file.size > MAX_SIZE) throw new Error("Image must be smaller than 5MB.");

  const ext =
    file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `products/${crypto.randomUUID()}-color.${ext}`;

  const supabase = createClient();
  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw new Error("Image upload failed: " + error.message);

  return supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}

function ColorRow({
  productId,
  item,
}: {
  productId: string;
  item: ColorImageItem;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const front = fd.get("front") as File;
    const back = fd.get("back") as File;

    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      if (!front?.size && !back?.size) {
        throw new Error("Please add at least one image.");
      }
      const frontUrl = front?.size ? await upload(front) : "";
      const backUrl = back?.size ? await upload(back) : "";
      const res = await setColorImages(productId, item.color, frontUrl, backUrl);
      if (res.error) throw new Error(res.error);
      form.reset();
      setMessage("Saved.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    if (!window.confirm(`${item.color}'s custom images will be removed. The main product image will be shown instead. Continue?`)) {
      return;
    }
    setBusy(true);
    setError(null);
    const res = await clearColorImages(productId, item.color);
    if (res.error) setError(res.error);
    router.refresh();
    setBusy(false);
  }

  return (
    <li className="space-y-3 p-4">
      <p className="font-medium">{item.color}</p>
      <div className="flex gap-4">
        {[
          ["Front", item.front],
          ["Back", item.back],
        ].map(([label, src]) => (
          <div key={label as string} className="text-xs text-muted">
            <p className="mb-1">{label}</p>
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="" className="h-24 w-20 object-cover" />
            ) : (
              <div className="flex h-24 w-20 items-center justify-center bg-line">
                main image
              </div>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-4 text-sm">
        <div>
          <label className="mb-1 block text-xs">Front image</label>
          <input
            name="front"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs">Back image</label>
          <input
            name="back"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="bg-foreground px-5 py-2 text-xs uppercase tracking-wider text-background disabled:opacity-60"
        >
          {busy ? "Saving..." : "Save"}
        </button>
        {(item.front || item.back) && (
          <button
            type="button"
            onClick={clear}
            disabled={busy}
            className="text-xs text-red-600 underline disabled:opacity-50"
          >
            Remove custom images
          </button>
        )}
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
    </li>
  );
}

export default function ColorImages({
  productId,
  items,
}: {
  productId: string;
  items: ColorImageItem[];
}) {
  if (items.length === 0) return null;

  return (
    <section className="mt-12 max-w-3xl border-t border-line pt-8">
      <h2 className="mb-1 text-xl font-semibold">Color images</h2>
      <p className="mb-4 text-sm text-muted">
        Separate front/back images for each color. Customers see these when they select
        that color. If none are set, the main product image is shown.
      </p>
      <ul className="divide-y divide-line border border-line bg-white">
        {items.map((it) => (
          <ColorRow key={it.color} productId={productId} item={it} />
        ))}
      </ul>
    </section>
  );
}