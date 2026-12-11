"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { PageBanner } from "@/components/page-banner";
import { ProductCard } from "@/components/product-card";
import { useProductMap } from "@/components/catalog-provider";
import type { Product } from "@/lib/products";
import { useShop } from "@/store/shop-store";

export default function WishlistPage() {
  const { wishlist } = useShop();
  const productMap = useProductMap();
  const items = wishlist.map((id) => productMap.get(id)).filter((p): p is Product => Boolean(p));

  return (
    <>
      <PageBanner title="Wishlist" crumbs={[{ label: "Wishlist" }]} />
      <section className="bg-canvas py-12">
        <div className="container-x">
          {items.length ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} size="sm" />
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-md rounded-xl bg-white p-12 text-center shadow-sm">
              <Heart className="mx-auto size-12 text-brand-300" />
              <h2 className="mt-4 text-xl font-bold">No favourites yet</h2>
              <p className="mt-2 text-sm text-neutral-500">
                Tap the heart on any bake to save it here.
              </p>
              <Link href="/shop" className="btn-primary mt-6">
                Browse the shop
              </Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
