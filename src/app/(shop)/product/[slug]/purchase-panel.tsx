"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Heart, Minus, Plus, ShoppingCart } from "lucide-react";
import { toast } from "@/components/toaster";
import { formatNaira, unitPrice, type Product } from "@/lib/products";
import { shop, useShop } from "@/store/shop-store";

export function PurchasePanel({ product }: { product: Product }) {
  const router = useRouter();
  const { wishlist } = useShop();
  const [optionId, setOptionId] = useState(product.options?.[0]?.id);
  const [qty, setQty] = useState(1);
  const price = unitPrice(product, optionId) ?? product.price;
  const wished = wishlist.includes(product.id);

  function add(goToCart = false) {
    shop.addToCart(product.id, optionId, qty);
    toast(`${qty} × ${product.name} added to cart`);
    if (goToCart) router.push("/cart");
  }

  return (
    <div className="mt-6">
      <p className="text-3xl font-extrabold text-brand-600">
        {product.compareAt && !product.options && (
          <span className="mr-3 text-lg font-medium text-neutral-400 line-through">
            {formatNaira(product.compareAt)}
          </span>
        )}
        {formatNaira(price)}
      </p>

      {product.options && (
        <fieldset className="mt-6">
          <legend className="label">Choose an option</legend>
          <div className="flex flex-wrap gap-2">
            {product.options.map((o) => (
              <label
                key={o.id}
                className={`cursor-pointer rounded-md border px-4 py-2 text-sm transition ${
                  optionId === o.id
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-neutral-200 hover:border-brand-400"
                }`}
              >
                <input
                  type="radio"
                  name="option"
                  value={o.id}
                  checked={optionId === o.id}
                  onChange={() => setOptionId(o.id)}
                  className="sr-only"
                />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-md border border-neutral-200">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="grid size-11 place-items-center text-neutral-600 hover:text-brand-600"
            aria-label="Decrease quantity"
          >
            <Minus className="size-4" />
          </button>
          <span className="w-10 text-center font-semibold" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(99, q + 1))}
            className="grid size-11 place-items-center text-neutral-600 hover:text-brand-600"
            aria-label="Increase quantity"
          >
            <Plus className="size-4" />
          </button>
        </div>
        <button type="button" onClick={() => add()} className="btn-primary flex-1 sm:flex-none">
          <ShoppingCart className="size-4" /> Add to cart
        </button>
        <button
          type="button"
          onClick={() => add(true)}
          className="btn-outline !py-3 flex-1 sm:flex-none"
        >
          Buy now
        </button>
        <button
          type="button"
          onClick={() => {
            shop.toggleWishlist(product.id);
            toast(wished ? "Removed from wishlist" : "Saved to wishlist");
          }}
          className="grid size-11 place-items-center rounded-md border border-neutral-200 text-neutral-600 hover:border-brand-400 hover:text-brand-600"
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wished}
        >
          <Heart className={`size-4 ${wished ? "fill-brand-600 text-brand-600" : ""}`} />
        </button>
      </div>
    </div>
  );
}
