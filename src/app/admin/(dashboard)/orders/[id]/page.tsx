import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle, Phone } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/order-labels";
import { whatsappLink } from "@/lib/orders";
import { formatNaira } from "@/lib/products";
import { updateOrder } from "../../../actions";
import { ActionForm, SubmitButton } from "../../../_components/action-form";
import { Card, StatusBadge, formatDate } from "../../../_components/ui";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) notFound();

  const greeting = `Hello ${order.customerName.split(" ")[0]}, this is Tedose Bakery about your order ${order.reference}.`;

  return (
    <>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-brand-600">
        <ArrowLeft className="size-4" /> Orders
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-2xl font-extrabold tracking-tight">{order.reference}</h1>
        <StatusBadge status={order.status} />
        <StatusBadge status={order.paymentStatus} kind="payment" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Card>
            <h2 className="font-bold">Items</h2>
            <ul className="mt-3 divide-y divide-neutral-100">
              {order.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
                  <span>
                    <strong>{i.qty} ×</strong> {i.name}
                    {i.optionLabel && <span className="text-neutral-500"> ({i.optionLabel})</span>}
                    <span className="block text-xs text-neutral-400">{formatNaira(i.unitPrice)} each</span>
                  </span>
                  <span className="font-semibold">{formatNaira(i.unitPrice * i.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-2 border-t border-neutral-100 pt-4 text-sm">
              <Row label="Subtotal" value={formatNaira(order.subtotal)} />
              <Row
                label={order.fulfillment === "PICKUP" ? "Pickup" : `Delivery (${order.zoneName ?? "—"})`}
                value={order.deliveryFee ? formatNaira(order.deliveryFee) : "Free"}
              />
              <div className="flex justify-between text-base">
                <dt className="font-bold">Total</dt>
                <dd className="font-extrabold text-brand-600">{formatNaira(order.total)}</dd>
              </div>
            </dl>
          </Card>

          <Card>
            <h2 className="font-bold">Customer</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <Info label="Name" value={order.customerName} />
              <Info label="Phone" value={order.phone} />
              <Info label="Email" value={order.email ?? "—"} />
              <Info label="Placed" value={formatDate(order.createdAt)} />
              <Info
                label={order.fulfillment === "PICKUP" ? "Fulfilment" : "Deliver to"}
                value={order.fulfillment === "PICKUP" ? "Customer will pick up" : `${order.address}\n${order.zoneName ?? ""}`}
                wide
              />
              {order.notes && <Info label="Notes" value={order.notes} wide />}
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={whatsappLink(order.phone, greeting)} target="_blank" rel="noopener noreferrer" className="btn-outline">
                <MessageCircle className="size-4" /> WhatsApp customer
              </a>
              <a href={`tel:${order.phone.replace(/[^\d+]/g, "")}`} className="btn-outline">
                <Phone className="size-4" /> Call
              </a>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="font-bold">Update order</h2>
            <ActionForm action={updateOrder} className="mt-4 space-y-4">
              <input type="hidden" name="id" value={order.id} />
              <div>
                <label className="label" htmlFor="status">Order status</label>
                <select id="status" name="status" defaultValue={order.status} className="input">
                  {Object.entries(ORDER_STATUS_LABEL).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="paymentStatus">Payment</label>
                <select id="paymentStatus" name="paymentStatus" defaultValue={order.paymentStatus} className="input">
                  {Object.entries(PAYMENT_STATUS_LABEL).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
                {order.paymentMethod === "WHATSAPP" && (
                  <p className="mt-1 text-xs text-neutral-500">WhatsApp order: mark it Paid once you receive the transfer.</p>
                )}
              </div>
              <SubmitButton className="btn-primary w-full" pendingText="Saving…">Save</SubmitButton>
            </ActionForm>
          </Card>

          <Card>
            <h2 className="font-bold">Payment</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <Row label="Method" value={order.paymentMethod === "PAYSTACK" ? "Paystack (online)" : "WhatsApp"} />
              <Row label="Status" value={PAYMENT_STATUS_LABEL[order.paymentStatus]} />
              {order.paymentChannel && <Row label="Channel" value={order.paymentChannel.replace(/_/g, " ")} />}
              {order.paidAt && <Row label="Paid at" value={formatDate(order.paidAt)} />}
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-neutral-500">{label}</dt>
      <dd className="text-right font-medium capitalize">{value}</dd>
    </div>
  );
}

function Info({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <dt className="text-xs uppercase tracking-wide text-neutral-500">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-line">{value}</dd>
    </div>
  );
}
