"use client";

import { AppImage } from "@/components/app-image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { OrderTotals } from "@/components/order-totals";
import { formatNaira } from "@/lib/products";
import { useProductMap } from "@/components/catalog-provider";
import { cartLines, shop, useShop } from "@/store/shop-store";

export function CartView() {
  const { cart } = useShop();
  const lines = cartLines(cart, useProductMap());
  const subtotal = lines.reduce((s, l) => s + l.total, 0);

  if (!lines.length) {
    return (
      <div className="mx-auto max-w-md rounded-xl bg-white p-12 text-center shadow-sm">
        <ShoppingBag className="mx-auto size-12 text-brand-300" />
        <h2 className="mt-4 text-xl font-bold">Your cart is empty</h2>
        <p className="mt-2 text-sm text-neutral-500">
          Fresh bakes are waiting — fill it with something delicious.
        </p>
        <Link href="/shop" className="btn-primary mt-6">
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="overflow-hidden rounded-xl bg-white shadow-sm">
        <ul className="divide-y divide-neutral-100">
          {lines.map((l) => (
            <li key={`${l.productId}-${l.optionId ?? ""}`} className="flex gap-4 p-4 sm:p-5">
              <Link
                href={`/product/${l.product.slug}`}
                className="relative size-20 shrink-0 overflow-hidden rounded-md bg-brand-50 sm:size-24"
              >
                <AppImage src={l.product.image} alt="" fill sizes="96px" className="object-cover" />
              </Link>
              <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <Link
                    href={`/product/${l.product.slug}`}
                    className="font-semibold hover:text-brand-600"
                  >
                    {l.product.name}
                  </Link>
                  {l.option && <p className="text-xs text-neutral-500">{l.option.label}</p>}
                  <p className="mt-1 text-sm text-neutral-500">{formatNaira(l.price)} each</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center rounded-md border border-neutral-200">
                    <button
                      onClick={() => shop.setQty(l.productId, l.optionId, l.qty - 1)}
                      className="grid size-8 place-items-center text-neutral-600 hover:text-brand-600"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold">{l.qty}</span>
                    <button
                      onClick={() => shop.setQty(l.productId, l.optionId, l.qty + 1)}
                      className="grid size-8 place-items-center text-neutral-600 hover:text-brand-600"
                      aria-label="Increase quantity"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                  <p className="w-24 text-right font-bold">{formatNaira(l.total)}</p>
                  <button
                    onClick={() => shop.remove(l.productId, l.optionId)}
                    className="text-neutral-400 hover:text-red-600"
                    aria-label={`Remove ${l.product.name}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <div className="flex justify-between border-t border-neutral-100 p-4 sm:p-5">
          <Link href="/shop" className="text-sm font-medium text-brand-600 hover:underline">
            ← Continue shopping
          </Link>
          <button
            onClick={() => shop.clearCart()}
            className="text-sm text-neutral-500 hover:text-red-600"
          >
            Clear cart
          </button>
        </div>
      </div>

      <aside className="h-fit rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold">Order summary</h2>
        <OrderTotals subtotal={subtotal} delivery={null} deliveryNote="Pickup or delivery, chosen at checkout" />
        <Link href="/checkout" className="btn-primary mt-6 w-full">
          Proceed to checkout
        </Link>
      </aside>
    </div>
  );
}
