import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, LogOut, Package } from "lucide-react";
import { getStoreConfig } from "@/lib/catalog";
import { customerOrdersWhere, getCurrentCustomer } from "@/lib/customer-session";
import { prisma } from "@/lib/db";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/order-labels";
import { formatNaira } from "@/lib/products";
import { signOutCustomer } from "./actions";
import { AccountShell, Panel } from "./_shell";
import { PasswordForm, ProfileForm } from "./account-forms";

export const metadata: Metadata = { title: "My Account" };

export default async function AccountPage() {
  const me = await getCurrentCustomer();
  if (!me) redirect("/account/login");

  const [orders, config] = await Promise.all([
    prisma.order.findMany({
      where: customerOrdersWhere(me),
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { _count: { select: { items: true } } },
    }),
    getStoreConfig(),
  ]);

  return (
    <AccountShell title="My Account" crumb="My Account" wide>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel className="h-fit !p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-5">
            <div>
              <h2 className="text-lg font-bold">Hello{me.name ? `, ${me.name.split(" ")[0]}` : ""}</h2>
              <p className="text-sm text-neutral-500">Your orders</p>
            </div>
            <form action={signOutCustomer}>
              <button className="flex items-center gap-2 text-sm text-neutral-500 hover:text-brand-600">
                <LogOut className="size-4" /> Sign out
              </button>
            </form>
          </div>
          {orders.length ? (
            <ul className="divide-y divide-neutral-100 border-t border-neutral-100">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link href={`/account/orders/${o.reference}`} className="flex items-center gap-4 px-6 py-4 hover:bg-canvas">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-sm font-semibold">{o.reference}</p>
                      <p className="text-xs text-neutral-500">
                        {o.createdAt.toLocaleDateString("en-NG", { dateStyle: "medium", timeZone: "Africa/Lagos" })} ·{" "}
                        {o._count.items} item{o._count.items === 1 ? "" : "s"} · {o.fulfillment === "PICKUP" ? "Pickup" : "Delivery"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatNaira(o.total)}</p>
                      <p className="text-xs text-neutral-500">
                        {ORDER_STATUS_LABEL[o.status]} · {PAYMENT_STATUS_LABEL[o.paymentStatus]}
                      </p>
                    </div>
                    <ChevronRight className="size-4 text-neutral-300" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="border-t border-neutral-100 px-6 py-12 text-center">
              <Package className="mx-auto size-10 text-brand-300" />
              <p className="mt-3 text-sm text-neutral-600">No orders yet.</p>
              {me.email && !me.emailVerified && (
                <p className="mx-auto mt-2 max-w-sm text-xs text-neutral-500">
                  Ordered before as a guest with {me.email}? Sign in once with an email link to see those orders here.
                </p>
              )}
              <Link href="/shop" className="btn-primary mt-5">Browse the shop</Link>
            </div>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel>
            <h2 className="font-bold">Your details</h2>
            <p className="mt-1 text-xs text-neutral-500">Used to fill in checkout for you.</p>
            <ProfileForm
              customer={{
                name: me.name ?? "",
                phone: me.phone ? `+${me.phone}` : "",
                email: me.email ?? "",
                emailVerified: Boolean(me.emailVerified),
                address: me.address ?? "",
                zoneId: me.zoneId ?? "",
              }}
              zones={config.zones}
            />
          </Panel>
          <Panel>
            <h2 className="font-bold">{me.passwordHash ? "Change password" : "Add a password"}</h2>
            {!me.passwordHash && (
              <p className="mt-1 text-xs text-neutral-500">Optional. Lets you sign in with your phone number or email.</p>
            )}
            <PasswordForm hasPassword={Boolean(me.passwordHash)} />
          </Panel>
        </div>
      </div>
    </AccountShell>
  );
}
