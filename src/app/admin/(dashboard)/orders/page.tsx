import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { ORDER_STATUS_LABEL } from "@/lib/order-labels";
import { formatNaira } from "@/lib/products";
import type { Prisma } from "@/generated/prisma/client";
import type { OrderStatus } from "@/generated/prisma/enums";
import { Card, PageHeader, StatusBadge, formatDate } from "../../_components/ui";

export const metadata: Metadata = { title: "Orders" };

const PAGE_SIZE = 30;
const OPEN: OrderStatus[] = ["PENDING", "CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY"];

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = first(sp.status);
  const q = first(sp.q).trim();
  const page = Math.max(1, Number(first(sp.page)) || 1);

  const where: Prisma.OrderWhereInput = {};
  if (status === "open") where.status = { in: OPEN };
  else if (status in ORDER_STATUS_LABEL) where.status = status as OrderStatus;
  if (q) {
    where.OR = [
      { reference: { contains: q, mode: "insensitive" } },
      { customerName: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
      { email: { contains: q, mode: "insensitive" } },
    ];
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { items: true } } },
    }),
    prisma.order.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const href = (patch: Record<string, string>) => {
    const next = new URLSearchParams({ ...(status && { status }), ...(q && { q }), ...patch });
    for (const [k, v] of [...next]) if (!v) next.delete(k);
    const s = next.toString();
    return `/admin/orders${s ? `?${s}` : ""}`;
  };

  const tabs = [
    ["", "All"],
    ["open", "Open"],
    ...Object.entries(ORDER_STATUS_LABEL),
  ];

  return (
    <>
      <PageHeader title="Orders" description={`${total} order${total === 1 ? "" : "s"}`} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map(([value, label]) => (
            <Link
              key={value}
              href={href({ status: value, page: "" })}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${
                status === value ? "bg-brand-600 font-semibold text-white" : "bg-white text-neutral-600 ring-1 ring-neutral-200 hover:ring-brand-300"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
        <form action="/admin/orders" className="relative ml-auto w-full sm:w-72">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} placeholder="Reference, name, phone…" className="input pr-10" aria-label="Search orders" />
          <button className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-neutral-500" aria-label="Search">
            <Search className="size-4" />
          </button>
        </form>
      </div>

      <Card className="!p-0">
        {orders.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-neutral-100 text-left text-xs uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-3 py-3 font-medium">Customer</th>
                  <th className="px-3 py-3 font-medium">Fulfilment</th>
                  <th className="px-3 py-3 font-medium">Payment</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-neutral-50">
                    <td className="px-5 py-3">
                      <Link href={`/admin/orders/${o.id}`} className="font-mono font-semibold text-brand-700 hover:underline">
                        {o.reference}
                      </Link>
                      <p className="text-xs text-neutral-400">{formatDate(o.createdAt)}</p>
                    </td>
                    <td className="px-3 py-3">
                      {o.customerName}
                      <p className="text-xs text-neutral-500">{o.phone}</p>
                    </td>
                    <td className="px-3 py-3 text-neutral-600">
                      {o.fulfillment === "PICKUP" ? "Pickup" : `Delivery · ${o.zoneName ?? ""}`}
                      <p className="text-xs text-neutral-400">{o._count.items} item{o._count.items === 1 ? "" : "s"}</p>
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={o.paymentStatus} kind="payment" />
                      <p className="mt-0.5 text-xs text-neutral-400">{o.paymentMethod === "PAYSTACK" ? "Paystack" : "WhatsApp"}</p>
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-5 py-3 text-right font-semibold">{formatNaira(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-6 py-12 text-center text-sm text-neutral-500">No orders match.</p>
        )}
      </Card>

      {pages > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
          {page > 1 ? <Link href={href({ page: String(page - 1) })} className="btn-outline">← Newer</Link> : <span />}
          <span className="text-neutral-500">Page {page} of {pages}</span>
          {page < pages ? <Link href={href({ page: String(page + 1) })} className="btn-outline">Older →</Link> : <span />}
        </nav>
      )}
    </>
  );
}
