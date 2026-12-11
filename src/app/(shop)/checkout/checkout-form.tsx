"use client";

import { AppImage } from "@/components/app-image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2, Lock, MapPin, MessageCircle, ShoppingBag, Store, Truck, UserRound } from "lucide-react";
import { OrderTotals } from "@/components/order-totals";
import { useProductMap } from "@/components/catalog-provider";
import {
  deliveryFee,
  formatNaira,
  type Fulfillment,
  type StoreConfig,
} from "@/lib/products";
import { cartLines, useShop } from "@/store/shop-store";

const SAVED_KEY = "tedose-checkout-v1";

type SavedDetails = {
  name?: string;
  phone?: string;
  email?: string;
  fulfillment?: Fulfillment;
  zoneId?: string;
  address?: string;
};

function loadSaved(): SavedDetails {
  try {
    return JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? "{}") as SavedDetails;
  } catch {
    return {};
  }
}

export function CheckoutForm({ config }: { config: StoreConfig }) {
  const { cart } = useShop();
  const lines = cartLines(cart, useProductMap());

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

  return <CheckoutWithAccount config={config} lines={lines} cart={cart} />;
}

type AccountDetails = { name: string; phone: string; email: string; address: string; zoneId: string };

/** Looks up the signed-in customer (if any) so checkout can be pre-filled. */
function CheckoutWithAccount(props: Omit<Parameters<typeof CheckoutDetails>[0], "account">) {
  const [account, setAccount] = useState<AccountDetails | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    fetch("/api/account/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((a) => live && setAccount(a));
    return () => {
      live = false;
    };
  }, []);

  if (account === undefined) {
    return (
      <div className="flex justify-center rounded-xl bg-white p-12 shadow-sm">
        <Loader2 className="size-6 animate-spin text-brand-600" />
      </div>
    );
  }
  // Only mounts on the client once the cart has loaded, so reading localStorage here is safe.
  return <CheckoutDetails {...props} account={account} />;
}

function CheckoutDetails({
  config,
  lines,
  cart,
  account,
}: {
  config: StoreConfig;
  lines: ReturnType<typeof cartLines>;
  cart: ReturnType<typeof useShop>["cart"];
  account: AccountDetails | null;
}) {
  // Details saved on this device, topped up with the customer's account details.
  const [saved] = useState<SavedDetails>(() => {
    const local = loadSaved();
    if (!account) return local;
    return {
      ...local,
      name: account.name || local.name,
      phone: account.phone || local.phone,
      email: account.email || local.email,
      address: account.address || local.address,
      zoneId: account.zoneId || local.zoneId,
    };
  });
  const [createAccount, setCreateAccount] = useState(false);
  const allowed = (f?: Fulfillment) =>
    f === "PICKUP" ? config.pickupEnabled : f === "DELIVERY" ? config.deliveryEnabled : false;
  const [fulfillment, setFulfillment] = useState<Fulfillment>(
    allowed(saved.fulfillment) ? saved.fulfillment! : config.deliveryEnabled ? "DELIVERY" : "PICKUP",
  );
  const [zoneId, setZoneId] = useState(
    config.zones.some((z) => z.id === saved.zoneId) ? saved.zoneId! : "",
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"PAYSTACK" | "WHATSAPP" | null>(null);

  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const zone = config.zones.find((z) => z.id === zoneId);
  const delivery =
    fulfillment === "PICKUP"
      ? 0
      : zone
        ? deliveryFee(subtotal, "DELIVERY", zone.fee, config.freeDeliveryThreshold)
        : null;
  const freeHint =
    fulfillment === "DELIVERY" &&
    config.freeDeliveryThreshold !== null &&
    subtotal < config.freeDeliveryThreshold
      ? `Add ${formatNaira(config.freeDeliveryThreshold - subtotal)} more for free delivery.`
      : null;

  const canPayOnline = config.paystackEnabled;
  const canWhatsApp = Boolean(config.whatsappNumber);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const paymentMethod = submitter?.value === "WHATSAPP" ? "WHATSAPP" : "PAYSTACK";
    const form = new FormData(e.currentTarget);
    const details = {
      name: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? ""),
      email: String(form.get("email") ?? ""),
      address: String(form.get("address") ?? ""),
    };

    if (paymentMethod === "PAYSTACK" && !details.email.trim()) {
      setError("Please enter your email address. Paystack sends your receipt there.");
      return;
    }

    setError(null);
    setPending(paymentMethod);

    try {
      if (form.get("remember")) {
        window.localStorage.setItem(SAVED_KEY, JSON.stringify({ ...details, fulfillment, zoneId }));
      } else {
        window.localStorage.removeItem(SAVED_KEY);
      }
    } catch {
      /* storage unavailable, nothing to remember */
    }

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: { ...details, notes: form.get("notes") },
          ...(!account && createAccount && { createAccount: { password: String(form.get("accountPassword") ?? "") } }),
          fulfillment,
          zoneId: fulfillment === "DELIVERY" ? zoneId : undefined,
          address: details.address,
          paymentMethod,
          items: cart,
        }),
      });
      const data = (await res.json()) as { redirectUrl?: string; error?: string };
      if (!res.ok || !data.redirectUrl) {
        throw new Error(data.error ?? "Could not place your order. Please try again.");
      }
      // Paystack's hosted checkout, or our confirmation page for WhatsApp orders.
      window.location.assign(data.redirectUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setPending(null);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_400px]">
      <div className="space-y-6">
        <section className="rounded-xl bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Your details</h2>
            {account ? (
              <Link href="/account" className="flex items-center gap-1.5 text-sm text-neutral-600 hover:text-brand-600">
                <UserRound className="size-4" /> Signed in{account.name ? ` as ${account.name.split(" ")[0]}` : ""}
              </Link>
            ) : (
              <Link href="/account/login?next=/checkout" className="text-sm font-medium text-brand-600 hover:underline">
                Have an account? Sign in
              </Link>
            )}
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field label="Full name" name="name" autoComplete="name" required defaultValue={saved.name} />
            <Field
              label="Phone number"
              name="phone"
              type="tel"
              autoComplete="tel"
              required
              placeholder="0803 123 4567"
              defaultValue={saved.phone}
            />
            <div className="sm:col-span-2">
              <Field
                label="Email address"
                name="email"
                type="email"
                autoComplete="email"
                defaultValue={saved.email}
              />
              <p className="mt-1 text-xs text-neutral-500">
                Needed for online payment. Your receipt will be sent here.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-bold">Pickup or delivery?</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {config.deliveryEnabled && (
              <Choice
                checked={fulfillment === "DELIVERY"}
                onSelect={() => setFulfillment("DELIVERY")}
                icon={<Truck className="size-5" />}
                title="Delivery"
                text="We deliver across Lagos. The fee depends on your area."
              />
            )}
            {config.pickupEnabled && (
              <Choice
                checked={fulfillment === "PICKUP"}
                onSelect={() => setFulfillment("PICKUP")}
                icon={<Store className="size-5" />}
                title="Pickup"
                text="Collect from our bakery. Free."
              />
            )}
          </div>

          {fulfillment === "PICKUP" ? (
            <div className="mt-5 flex gap-3 rounded-lg bg-canvas p-4 text-sm">
              <MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" />
              <div>
                <p className="font-semibold">Pick up from</p>
                <p className="text-neutral-600">
                  {config.pickupAddress || "We'll send you our pickup address when we confirm your order."}
                </p>
                {config.pickupHours && <p className="mt-1 text-neutral-500">{config.pickupHours}</p>}
              </div>
            </div>
          ) : (
            <div className="mt-5 grid gap-5">
              <div>
                <label className="label" htmlFor="zone">
                  Delivery area (Lagos)
                </label>
                <select
                  id="zone"
                  required
                  value={zoneId}
                  onChange={(e) => setZoneId(e.target.value)}
                  className="input"
                >
                  <option value="" disabled>
                    Choose your area…
                  </option>
                  {config.zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name} — {formatNaira(z.fee)}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-neutral-500">
                  Area not listed? Order on WhatsApp and we&apos;ll quote delivery for you.
                </p>
              </div>
              <div>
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
                  placeholder="House number, street, nearest bus stop or landmark"
                  defaultValue={saved.address}
                />
              </div>
            </div>
          )}

          <div className="mt-5">
            <label className="label" htmlFor="notes">
              Order notes <span className="font-normal text-neutral-400">(optional)</span>
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={2}
              className="input"
              placeholder="Cake message, preferred delivery time, gate code…"
            />
          </div>

          <label className="mt-4 flex items-center gap-2 text-sm text-neutral-600">
            <input type="checkbox" name="remember" defaultChecked className="size-4 accent-brand-600" />
            Save my details on this device for next time
          </label>

          {!account && (
            <div className="mt-4 rounded-lg border border-neutral-200 p-4">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={createAccount}
                  onChange={(e) => setCreateAccount(e.target.checked)}
                  className="size-4 accent-brand-600"
                />
                Create an account so I can see my orders later
              </label>
              {createAccount && (
                <div className="mt-3">
                  <label className="label" htmlFor="accountPassword">Choose a password</label>
                  <input
                    id="accountPassword"
                    name="accountPassword"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className="input"
                  />
                  <p className="mt-1 text-xs text-neutral-500">
                    At least 8 characters. You&apos;ll sign in with your phone number or email.
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <aside className="h-fit rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold">Your order</h2>
        <ul className="mt-4 divide-y divide-neutral-100">
          {lines.map((l) => (
            <li key={`${l.productId}-${l.optionId ?? ""}`} className="flex items-center gap-3 py-3">
              <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-brand-50">
                <AppImage src={l.product.image} alt="" fill sizes="48px" className="object-cover" />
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
        <OrderTotals
          subtotal={subtotal}
          delivery={delivery}
          deliveryLabel={fulfillment === "PICKUP" ? "Pickup" : zone ? `Delivery · ${zone.name}` : "Delivery"}
          deliveryNote="Choose your area"
          hint={freeHint}
        />

        {error && (
          <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="mt-6 space-y-3">
          {canPayOnline && (
            <button type="submit" value="PAYSTACK" disabled={pending !== null} className="btn-primary w-full">
              {pending === "PAYSTACK" ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
              {pending === "PAYSTACK" ? "Connecting to Paystack…" : "Pay online now"}
            </button>
          )}
          {canWhatsApp && (
            <button
              type="submit"
              value="WHATSAPP"
              disabled={pending !== null}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#25D366] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1ebe5a] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending === "WHATSAPP" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <MessageCircle className="size-4" />
              )}
              Order on WhatsApp
            </button>
          )}
          {!canPayOnline && !canWhatsApp && (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Ordering is paused right now. Please check back soon.
            </p>
          )}
        </div>
        <p className="mt-3 text-center text-xs text-neutral-500">
          {canPayOnline && "Pay by card, bank transfer or USSD through Paystack. "}
          {canWhatsApp && "Or send your order to us on WhatsApp and pay on confirmation."}
        </p>
      </aside>
    </form>
  );
}

function Choice({
  checked,
  onSelect,
  icon,
  title,
  text,
}: {
  checked: boolean;
  onSelect: () => void;
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <label
      className={`flex cursor-pointer gap-3 rounded-lg border p-4 transition ${
        checked ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600" : "border-neutral-200 hover:border-brand-300"
      }`}
    >
      <input type="radio" name="fulfillment" checked={checked} onChange={onSelect} className="sr-only" />
      <span className={checked ? "text-brand-600" : "text-neutral-500"}>{icon}</span>
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="text-xs text-neutral-500">{text}</span>
      </span>
    </label>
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
