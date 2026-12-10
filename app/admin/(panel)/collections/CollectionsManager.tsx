"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { optimizeImage } from "@/lib/image-optimize";
import {
  createCollection,
  updateCollection,
  moveCollection,
  deleteCollection,
} from "./actions";

export type CollectionItem = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
};

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024;

async function uploadImage(original: File): Promise<string> {
  const file = await optimizeImage(original);
  if (!ALLOWED.includes(file.type)) {
    throw new Error("Only JPG, PNG or WEBP images are allowed.");
  }
  if (file.size > MAX_SIZE) throw new Error("Image must be smaller than 5MB.");

  const ext =
    file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `collections/${crypto.randomUUID()}.${ext}`;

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

function CollectionForm({
  initial,
  onDone,
  onCancel,
}: {
  initial: CollectionItem | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError(null);

    try {
      const fd = new FormData(form);
      const file = fd.get("image") as File;
      fd.delete("image");
      if (file?.size) fd.set("image_url", await uploadImage(file));

      const res = initial
        ? await updateCollection(initial.id, fd)
        : await createCollection(fd);
      if (res.error) throw new Error(res.error);

      form.reset();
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
      className="mb-10 max-w-xl space-y-4 border border-line bg-white p-5"
    >
      <h2 className="text-lg font-semibold">
        {initial ? "Edit collection" : "New collection"}
      </h2>

      <div>
        <label className="mb-1 block text-sm">Name *</label>
        <input
          name="name"
          required
          defaultValue={initial?.name ?? ""}
          placeholder="Gaming T-shirts"
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm">
          Short text (shown on the collection tile)
        </label>
        <input
          name="description"
          maxLength={120}
          defaultValue={initial?.description ?? ""}
          placeholder="Stand Out"
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm">
          Slug (URL name, generated from the name if left empty)
        </label>
        <input
          name="slug"
          defaultValue={initial?.slug ?? ""}
          placeholder="gaming"
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm">
          Cover image {initial ? "(upload a new one to replace)" : "(optional)"}
        </label>
        {initial?.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={initial.image_url}
            alt=""
            className="mb-2 h-24 w-20 object-cover"
          />
        )}
        <input
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
        />
      </div>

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
          {busy ? "Saving..." : initial ? "Save changes" : "Add collection"}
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

export default function CollectionsManager({
  collections,
}: {
  collections: CollectionItem[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<CollectionItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function move(id: string, dir: "up" | "down") {
    setBusy(true);
    setError(null);
    const res = await moveCollection(id, dir);
    if (res.error) setError(res.error);
    router.refresh();
    setBusy(false);
  }

  async function remove(c: CollectionItem) {
    if (
      !window.confirm(
        `"${c.name}" will be deleted. Products are not deleted, only removed from this collection. Continue?`
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    const res = await deleteCollection(c.id);
    if (res.error) setError(res.error);
    if (editing?.id === c.id) setEditing(null);
    router.refresh();
    setBusy(false);
  }

  return (
    <div>
      <CollectionForm
        key={editing?.id ?? "new"}
        initial={editing}
        onDone={() => {
          setEditing(null);
          router.refresh();
        }}
        onCancel={() => setEditing(null)}
      />

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {collections.length === 0 ? (
        <p className="text-sm text-muted">No collections yet.</p>
      ) : (
        <div className="max-w-3xl overflow-x-auto border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Order</th>
                <th className="p-3">Image</th>
                <th className="p-3">Name</th>
                <th className="p-3">Status</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {collections.map((c, i) => (
                <tr key={c.id} className="border-b border-line last:border-0">
                  <td className="p-3">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => move(c.id, "up")}
                        disabled={busy || i === 0}
                        aria-label="Move up"
                        className="border border-line px-2 py-1 disabled:opacity-30"
                      >
                        &uarr;
                      </button>
                      <button
                        type="button"
                        onClick={() => move(c.id, "down")}
                        disabled={busy || i === collections.length - 1}
                        aria-label="Move down"
                        className="border border-line px-2 py-1 disabled:opacity-30"
                      >
                        &darr;
                      </button>
                    </div>
                  </td>
                  <td className="p-3">
                    {c.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={c.image_url}
                        alt=""
                        className="h-14 w-11 object-cover"
                      />
                    ) : (
                      <div className="h-14 w-11 bg-line" />
                    )}
                  </td>
                  <td className="p-3">
                    <p className="font-medium">{c.name}</p>
                    {c.description && (
                      <p className="text-xs text-muted">{c.description}</p>
                    )}
                    <p className="text-xs text-muted">/{c.slug}</p>
                  </td>
                  <td className="p-3">{c.is_active ? "Active" : "Hidden"}</td>
                  <td className="space-x-3 p-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(c);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(c)}
                      disabled={busy}
                      className="text-red-600 underline disabled:opacity-50"
                    >
                      Delete
                    </button>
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