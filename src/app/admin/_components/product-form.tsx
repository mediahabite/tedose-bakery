"use client";

import { useEffect, useState, useTransition } from "react";
import { ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import { slugify } from "@/lib/products";
import { deleteProduct, saveProduct } from "../actions";
import { ActionForm, SubmitButton } from "./action-form";

type Option = { key: string; id: string; label: string; price: string };

export type ProductFormValues = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  price: number;
  compareAt: number | null;
  featured: boolean;
  popular: boolean;
  active: boolean;
  categoryId: string;
  options: { id: string; label: string; price: number }[];
};

let nextKey = 0;
const newKey = () => `new-${nextKey++}`;

export function ProductForm({
  product,
  categories,
  uploadsEnabled,
  hasOrders = false,
}: {
  product?: ProductFormValues;
  categories: { id: string; name: string }[];
  uploadsEnabled: boolean;
  hasOrders?: boolean;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [options, setOptions] = useState<Option[]>(
    product?.options.map((o) => ({ key: o.id, id: o.id, label: o.label, price: String(o.price) })) ?? [],
  );
  const [preview, setPreview] = useState<string | null>(product?.image ?? null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();

  useEffect(() => () => {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }, [objectUrl]);

  function updateOption(key: string, patch: Partial<Option>) {
    setOptions((list) => list.map((o) => (o.key === key ? { ...o, ...patch } : o)));
  }

  return (
    <ActionForm action={saveProduct} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      {product && <input type="hidden" name="id" value={product.id} />}

      <div className="space-y-6">
        <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-neutral-100">
          <h2 className="font-bold">Details</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="name">Name</label>
              <input
                id="name"
                name="name"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="slug">URL slug</label>
              <input
                id="slug"
                name="slug"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugTouched(true);
                }}
                className="input font-mono"
              />
              <p className="mt-1 truncate text-xs text-neutral-500">/product/{slug || "…"}</p>
            </div>
            <div>
              <label className="label" htmlFor="categoryId">Category</label>
              <select id="categoryId" name="categoryId" required defaultValue={product?.categoryId ?? ""} className="input">
                <option value="" disabled>Choose…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                required
                rows={4}
                defaultValue={product?.description}
                className="input"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-neutral-100">
          <h2 className="font-bold">Pricing</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="price">Price (₦)</label>
              <input
                id="price"
                name="price"
                inputMode="numeric"
                defaultValue={product && !product.options.length ? product.price : ""}
                disabled={options.length > 0}
                placeholder={options.length ? "Set per option below" : "e.g. 8500"}
                className="input disabled:bg-neutral-50"
              />
            </div>
            <div>
              <label className="label" htmlFor="compareAt">
                Original price (₦) <span className="font-normal text-neutral-400">optional</span>
              </label>
              <input
                id="compareAt"
                name="compareAt"
                inputMode="numeric"
                defaultValue={product?.compareAt ?? ""}
                placeholder="Shows a discount badge"
                className="input"
              />
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Options</h3>
              <button
                type="button"
                onClick={() => setOptions((l) => [...l, { key: newKey(), id: "", label: "", price: "" }])}
                className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline"
              >
                <Plus className="size-4" /> Add option
              </button>
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              Sizes or packs with their own price, e.g. 6&quot; cake, 8&quot; cake. Leave empty for a single price.
            </p>
            {options.length > 0 && (
              <ul className="mt-3 space-y-2">
                {options.map((o) => (
                  <li key={o.key} className="flex gap-2">
                    <input type="hidden" name="optionId" value={o.id} />
                    <input
                      name="optionLabel"
                      value={o.label}
                      onChange={(e) => updateOption(o.key, { label: e.target.value })}
                      placeholder='Label, e.g. 8" (serves 14)'
                      aria-label="Option label"
                      className="input flex-1"
                    />
                    <input
                      name="optionPrice"
                      value={o.price}
                      onChange={(e) => updateOption(o.key, { price: e.target.value })}
                      inputMode="numeric"
                      placeholder="₦ price"
                      aria-label="Option price"
                      className="input !w-32"
                    />
                    <button
                      type="button"
                      onClick={() => setOptions((l) => l.filter((x) => x.key !== o.key))}
                      className="grid size-10 shrink-0 place-items-center rounded-md text-neutral-400 hover:bg-red-50 hover:text-red-600"
                      aria-label="Remove option"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <div className="space-y-6">
        <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-neutral-100">
          <h2 className="font-bold">Photo</h2>
          <div className="relative mt-4 aspect-square overflow-hidden rounded-lg bg-brand-50">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- local blob previews
              <img src={preview} alt="" className="size-full object-cover" />
            ) : (
              <div className="grid size-full place-items-center text-brand-300">
                <ImagePlus className="size-10" />
              </div>
            )}
          </div>
          <input type="hidden" name="image" value={product?.image ?? ""} />
          {uploadsEnabled ? (
            <label className="btn-outline mt-4 w-full cursor-pointer">
              <ImagePlus className="size-4" /> {preview ? "Replace photo" : "Upload photo"}
              <input
                type="file"
                name="imageFile"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const url = URL.createObjectURL(file);
                  setObjectUrl(url);
                  setPreview(url);
                }}
              />
            </label>
          ) : (
            <p className="mt-4 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Photo uploads need <code>IMAGEKIT_PRIVATE_KEY</code> and <code>IMAGEKIT_URL_ENDPOINT</code> on the server. Until then, new products
              can&apos;t be saved without a photo.
            </p>
          )}
          <p className="mt-2 text-xs text-neutral-500">JPG, PNG or WebP, up to 4MB. Square photos look best.</p>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-neutral-100">
          <h2 className="font-bold">Visibility</h2>
          <div className="mt-4 space-y-3 text-sm">
            <Toggle name="active" label="On sale in the shop" defaultChecked={product?.active ?? true} />
            <Toggle name="featured" label="Featured on the home page" defaultChecked={product?.featured} />
            <Toggle name="popular" label="Show in “Popular products”" defaultChecked={product?.popular} />
          </div>
        </section>

        <div className="space-y-3">
          <SubmitButton className="btn-primary w-full" pendingText="Saving…">
            {product ? "Save changes" : "Add product"}
          </SubmitButton>
          {product && (
            <button
              type="button"
              disabled={deleting}
              onClick={() => {
                const msg = hasOrders
                  ? "This product has past orders, so it will be hidden from the shop instead of deleted. Continue?"
                  : `Delete “${product.name}”? This can't be undone.`;
                if (window.confirm(msg)) startDelete(() => deleteProduct(product.id));
              }}
              className="flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              {deleting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              {hasOrders ? "Remove from shop" : "Delete product"}
            </button>
          )}
        </div>
      </div>
    </ActionForm>
  );
}

function Toggle({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-4 accent-brand-600" />
      {label}
    </label>
  );
}
