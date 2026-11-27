"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  createBanner,
  updateBanner,
  moveBanner,
  deleteBanner,
} from "./actions";

export type BannerItem = {
  id: string;
  image_url: string;
  mobile_image_url: string | null;
  link_type: "none" | "collection" | "product";
  link_id: string | null;
  is_active: boolean;
};

type Option = { id: string; name: string };

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024;

// Chhobi chhoto kore WebP-te convert (druto load hoy)
async function optimize(file: File, maxWidth: number): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxWidth / bitmap.width);
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.86)
    );
    if (!blob || blob.size >= file.size) return file;

    return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", {
      type: "image/webp",
    });
  } catch {
    return file;
  }
}

async function uploadImage(
  original: File,
  kind: "desktop" | "mobile",
  maxWidth: number
): Promise<string> {
  if (!ALLOWED.includes(original.type)) {
    throw new Error("Only JPG, PNG or WEBP images are allowed.");
  }
  const file = await optimize(original, maxWidth);
  if (file.size > MAX_SIZE) throw new Error("Image must be smaller than 5MB.");

  const ext =
    file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `banners/${crypto.randomUUID()}-${kind}.${ext}`;

  const supabase = createClient();
  const { error } = await supabase.storage
    .from("banner-images")
    .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw new Error("Image upload failed: " + error.message);

  return supabase.storage.from("banner-images").getPublicUrl(path).data.publicUrl;
}

const inputClass =
  "w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-foreground";

function BannerForm({
  initial,
  collections,
  products,
  onDone,
  onCancel,
}: {
  initial: BannerItem | null;
  collections: Option[];
  products: Option[];
  onDone: () => void;
  onCancel: () => void;
}) {
  const [linkType, setLinkType] = useState<string>(initial?.link_type ?? "none");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const options =
    linkType === "collection" ? collections : linkType === "product" ? products : [];

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError(null);

    try {
      const fd = new FormData(form);
      const desktop = fd.get("image") as File;
      const mobile = fd.get("mobile_image") as File;
      fd.delete("image");
      fd.delete("mobile_image");

      if (desktop?.size) {
        fd.set("image_url", await uploadImage(desktop, "desktop", 2400));
      } else if (!initial) {
        throw new Error("Please add a desktop banner image.");
      }

      if (mobile?.size) {
        fd.set("mobile_image_url", await uploadImage(mobile, "mobile", 1400));
      }

      const res = initial
        ? await updateBanner(initial.id, fd)
        : await createBanner(fd);
      if (res.error) throw new Error(res.error);

      form.reset();
      setLinkType("none");
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mb-10 max-w-xl space-y-5 border border-line bg-white p-5"
    >
      <h2 className="text-lg font-semibold">
        {initial ? "Edit banner" : "New banner"}
      </h2>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Desktop banner {initial ? "(upload a new one to replace)" : "*"}
        </label>
        {initial && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={initial.image_url}
            alt=""
            className="mb-2 h-24 w-full max-w-xs object-cover"
          />
        )}
        <input
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
        />
        <p className="mt-1 text-xs text-muted">
          Size: <strong>1920 x 840 px</strong> (wide, 16:7). Shown on laptop and PC.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Mobile banner (optional)
        </label>
        {initial?.mobile_image_url && (
          <div className="mb-2 flex items-end gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={initial.mobile_image_url}
              alt=""
              className="h-28 w-[90px] object-cover"
            />
            <label className="flex items-center gap-2 text-xs">
              <input name="remove_mobile" type="checkbox" />
              Remove mobile banner
            </label>
          </div>
        )}
        <input
          name="mobile_image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
        />
        <p className="mt-1 text-xs text-muted">
          Size: <strong>1080 x 1350 px</strong> (tall, 4:5). Shown on phones. If
          every banner has a mobile image, the phone slider becomes tall. Keep the
          important part in the middle.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm">Where should it link to?</label>
        <select
          name="link_type"
          value={linkType}
          onChange={(e) => setLinkType(e.target.value)}
          className={inputClass}
        >
          <option value="none">Nowhere</option>
          <option value="collection">A collection</option>
          <option value="product">A product</option>
        </select>
      </div>

      {linkType !== "none" && (
        <div>
          <select
            name="link_id"
            required
            defaultValue={initial?.link_id ?? ""}
            className={inputClass}
          >
            <option value="">Select...</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <label className="flex items-center gap-2 text-sm">
        <input
          name="is_active"
          type="checkbox"
          defaultChecked={initial ? initial.is_active : true}
        />
        Active (visible on the homepage)
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={busy}
          className="bg-foreground px-6 py-2.5 text-sm uppercase tracking-wider text-background disabled:opacity-60"
        >
          {busy ? "Saving..." : initial ? "Save changes" : "Add banner"}
        </button>
        {initial && (
          <button
            type="button"
            onClick={onCancel}
            className="border border-line px-6 py-2.5 text-sm uppercase tracking-wider"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default function BannersManager({
  banners,
  collections,
  products,
}: {
  banners: BannerItem[];
  collections: Option[];
  products: Option[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<BannerItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function linkLabel(b: BannerItem) {
    if (b.link_type === "collection") {
      return `Collection: ${collections.find((c) => c.id === b.link_id)?.name ?? "?"}`;
    }
    if (b.link_type === "product") {
      return `Product: ${products.find((p) => p.id === b.link_id)?.name ?? "?"}`;
    }
    return "No link";
  }

  async function move(id: string, dir: "up" | "down") {
    setBusy(true);
    setError(null);
    const res = await moveBanner(id, dir);
    if (res.error) setError(res.error);
    router.refresh();
    setBusy(false);
  }

  async function remove(b: BannerItem) {
    if (!window.confirm("Delete this banner?")) return;
    setBusy(true);
    setError(null);
    const res = await deleteBanner(b.id);
    if (res.error) setError(res.error);
    if (editing?.id === b.id) setEditing(null);
    router.refresh();
    setBusy(false);
  }

  return (
    <div>
      <BannerForm
        key={editing?.id ?? "new"}
        initial={editing}
        collections={collections}
        products={products}
        onDone={() => {
          setEditing(null);
          router.refresh();
        }}
        onCancel={() => setEditing(null)}
      />

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {banners.length === 0 ? (
        <p className="text-sm text-muted">No banners yet.</p>
      ) : (
        <ul className="max-w-3xl divide-y divide-line border border-line bg-white">
          {banners.map((b, i) => (
            <li key={b.id} className="flex flex-wrap items-center gap-4 p-3">
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => move(b.id, "up")}
                  disabled={busy || i === 0}
                  aria-label="Move up"
                  className="border border-line px-2 py-1 disabled:opacity-30"
                >
                  &uarr;
                </button>
                <button
                  type="button"
                  onClick={() => move(b.id, "down")}
                  disabled={busy || i === banners.length - 1}
                  aria-label="Move down"
                  className="border border-line px-2 py-1 disabled:opacity-30"
                >
                  &darr;
                </button>
              </div>

              <div className="flex items-end gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={b.image_url}
                  alt=""
                  className="h-20 w-44 object-cover"
                />
                {b.mobile_image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={b.mobile_image_url}
                    alt=""
                    className="h-20 w-16 object-cover"
                  />
                ) : (
                  <span className="flex h-20 w-16 items-center justify-center bg-line px-1 text-center text-[10px] text-muted">
                    no mobile image
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 text-sm">
                <p>{linkLabel(b)}</p>
                <p className="text-xs text-muted">
                  {b.is_active ? "Active" : "Hidden"}
                </p>
              </div>

              <div className="space-x-3 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(b);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="underline"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => remove(b)}
                  disabled={busy}
                  className="text-red-600 underline disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}