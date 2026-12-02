"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Loader2, Lock, ShoppingBag } from "lucide-react";
import { OrderTotals } from "@/components/order-totals";
import { formatNaira } from "@/lib/products";
import { cartLines, useShop } from "@/store/shop-store";

export function CheckoutForm() {
  const { cart } = useShop();
  const lines = cartLines(cart);
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: {
            name: form.get("name"),
            email: form.get("email"),
            phone: form.get("phone"),
            address: form.get("address"),
            notes: form.get("notes"),
          },
          items: cart,
        }),
      });
      const data = (await res.json()) as { authorizationUrl?: string; error?: string };
      if (!res.ok || !data.authorizationUrl) {
        throw new Error(data.error ?? "Could not start payment. Please try again.");
      }
      // Hand over to Paystack's secure checkout page.
      window.location.assign(data.authorizationUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setPending(false);
    }
  }

  if (!lines.length) {
    return (
      <div className="mx-auto max-w-md rounded-xl bg-white p-12 text-center shadow-sm">
        <ShoppingBag className="mx-auto size-12 text-brand-300" />
        <h2 className="mt-4 text-xl font-bold">Nothing to check out yet</h2>
        <Link href="/shop" className="btn-primary mt-6">
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_400px]">
      <div className="rounded-xl bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-lg font-bold">Delivery details</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <Field label="Full name" name="name" autoComplete="name" required />
          <Field label="Phone number" name="phone" type="tel" autoComplete="tel" required />
          <div className="sm:col-span-2">
            <Field label="Email address" name="email" type="email" autoComplete="email" required />
            <p className="mt-1 text-xs text-neutral-500">Your receipt will be sent here.</p>
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="address">
              Delivery address
            </label>
            <textarea
              id="address"
              name="address"
              required
              rows={3}
              autoComplete="street-address"
              className="input"
              placeholder="House number, street, area, city"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="notes">
              Order notes <span className="font-normal text-neutral-400">(optional)</span>
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={2}
              className="input"
              placeholder="Cake message, delivery instructions…"
            />
          </div>
        </div>
      </div>

      <aside className="h-fit rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold">Your order</h2>
        <ul className="mt-4 divide-y divide-neutral-100">
          {lines.map((l) => (
            <li key={`${l.productId}-${l.optionId ?? ""}`} className="flex items-center gap-3 py-3">
              <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-brand-50">
                <Image src={l.product.image} alt="" fill sizes="48px" className="object-cover" />
              </span>
              <span className="flex-1 text-sm">
                <span className="line-clamp-1 font-medium">{l.product.name}</span>
                <span className="text-xs text-neutral-500">
                  {l.option ? `${l.option.label} · ` : ""}Qty {l.qty}
                </span>
              </span>
              <span className="text-sm font-semibold">{formatNaira(l.total)}</span>
            </li>
          ))}
        </ul>
        <OrderTotals subtotal={subtotal} />

        {error && (
          <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button type="submit" disabled={pending} className="btn-primary mt-6 w-full">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
          {pending ? "Connecting to Paystack…" : "Pay securely with Paystack"}
        </button>
        <p className="mt-3 text-center text-xs text-neutral-500">
          Card, bank transfer, USSD and more. You&apos;ll be redirected to Paystack to complete
          payment.
        </p>
      </aside>
    </form>
  );
}

function Field({
  label,
  name,
  ...props
}: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <input id={name} name={name} className="input" {...props} />
    </div>
  );
}
