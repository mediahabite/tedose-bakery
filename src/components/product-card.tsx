"use client";

import { AppImage } from "@/components/app-image";
import Link from "next/link";
import { Heart, ShoppingCart, SlidersHorizontal } from "lucide-react";
import {
  discountPercent,
  formatNaira,
  priceRange,
  type Product,
} from "@/lib/products";
import { shop, useShop } from "@/store/shop-store";
import { toast } from "./toaster";

export function ProductCard({
  product,
  size = "md",
}: {
  product: Product;
  size?: "md" | "sm";
}) {
  const { wishlist } = useShop();
  const wished = wishlist.includes(product.id);
  const [min, max] = priceRange(product);
  const discount = discountPercent(product);
  const href = `/product/${product.slug}`;
  const small = size === "sm";

  return (
    <article
      className={`group flex flex-col rounded-lg border border-neutral-100 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition hover:-translate-y-0.5 hover:shadow-lg ${
        small ? "p-2.5" : ""
      }`}
    >
      <div
        className={`relative overflow-hidden bg-brand-50 ${
          small ? "aspect-square rounded-md" : "aspect-[4/3] rounded-t-lg"
        }`}
      >
        <Link href={href} aria-label={product.name}>
          <AppImage
            src={product.image}
            alt={product.name}
            fill
            sizes={small ? "(min-width:1024px) 20vw, 50vw" : "(min-width:1024px) 25vw, 50vw"}
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>
        {discount > 0 && (
          <span className="absolute left-2 top-2 rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
            -{discount}%
          </span>
        )}
        <button
          type="button"
          onClick={() => {
            shop.toggleWishlist(product.id);
            toast(wished ? "Removed from wishlist" : "Saved to wishlist");
          }}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wished}
          className="absolute bottom-2 right-2 grid size-8 place-items-center rounded-full bg-white text-neutral-700 shadow-md transition hover:text-brand-600"
        >
          <Heart className={`size-4 ${wished ? "fill-brand-600 text-brand-600" : ""}`} />
        </button>
      </div>

      <div className={`flex flex-1 flex-col ${small ? "pt-3" : "p-4"}`}>
        <h3
          className={`line-clamp-2 ${
            small ? "min-h-10 text-[13px] text-neutral-600" : "text-sm font-semibold text-ink"
          }`}
        >
          <Link href={href} className="hover:text-brand-600">
            {product.name}
          </Link>
        </h3>
        <p className={`mt-1 text-sm font-bold ${small ? "text-ink" : "text-brand-600"}`}>
          {product.compareAt && (
            <span className="mr-1.5 text-xs font-normal text-neutral-400 line-through">
              {formatNaira(product.compareAt)}
            </span>
          )}
          {min === max ? formatNaira(min) : `${formatNaira(min)} – ${formatNaira(max)}`}
        </p>

        <div className="mt-auto pt-3">
          {product.options?.length ? (
            <Link href={href} className="btn-outline w-full !py-1.5 text-xs">
              <SlidersHorizontal className="size-3.5" />
              Select options
            </Link>
          ) : (
            <button
              type="button"
              className="btn-outline w-full !py-1.5 text-xs"
              onClick={() => {
                shop.addToCart(product.id);
                toast(`${product.name} added to cart`);
              }}
            >
              <ShoppingCart className="size-3.5" />
              Add to cart
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
