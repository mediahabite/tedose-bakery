import Link from "next/link";
import { CheckCircle2, Clock, MessageCircle, XCircle } from "lucide-react";
import { formatNaira } from "@/lib/products";
import { getStoreConfig } from "@/lib/catalog";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_STATUS_LABEL,
  getOrderByReference,
  orderWhatsAppMessage,
  syncPaystackPayment,
  whatsappLink,
} from "@/lib/orders";
import { ClearCartOnSuccess } from "./clear-cart";

/** Server component: looks an order up by reference and renders it. */
export async function OrderReceipt({
  reference,
  clearCart = false,
  showCustomer = false,
}: {
  reference: string;
  /** Empty the browser cart once the order is placed (checkout return page). */
  clearCart?: boolean;
  /** Show name/phone/address. Only on the checkout return page, not public lookups. */
  showCustomer?: boolean;
}) {
  let order = await getOrderByReference(reference);
  if (!order) {
    return (
      <StatusCard
        tone="error"
        title="We couldn't find that order"
        text="Double-check your order reference (it looks like TDS-XXXXXXX-XXXXXX) and try again."
      />
    );
  }

  // Coming back from Paystack before the webhook arrives: check with Paystack directly.
  let gatewayMessage: string | undefined;
  let txStatus: string | undefined;
  if (order.paymentMethod === "PAYSTACK" && order.paymentStatus === "UNPAID") {
    const { tx } = await syncPaystackPayment(reference);
    txStatus = tx?.status;
    gatewayMessage = tx?.gateway_response;
    order = (await getOrderByReference(reference))!;
  }

  const config = await getStoreConfig();
  const paid = order.paymentStatus === "PAID";
  const isWhatsApp = order.paymentMethod === "WHATSAPP";
  const placed = paid || isWhatsApp;
  const processing = txStatus === "ongoing" || txStatus === "pending";
  const cancelled = order.status === "CANCELLED";

  return (
    <div className="space-y-6">
      {placed && clearCart && <ClearCartOnSuccess />}

      {cancelled ? (
        <StatusCard tone="error" title="This order was cancelled" text="Contact us if you have any questions." />
      ) : paid ? (
        <StatusCard
          tone="success"
          title={showCustomer ? "Payment successful — thank you!" : "Paid"}
          text={`Our bakers have your order. Status: ${ORDER_STATUS_LABEL[order.status]}.`}
        />
      ) : isWhatsApp ? (
        showCustomer && config.whatsappNumber ? (
          <div className="rounded-xl bg-white p-6 text-center shadow-sm sm:p-8">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 text-[#25D366]">
              <MessageCircle className="size-7" />
            </span>
            <h2 className="mt-4 text-xl font-bold">One last step: send your order on WhatsApp</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-neutral-600">
              Your order is saved. Tap below to send it to us on WhatsApp. We&apos;ll confirm it and
              share payment details.
            </p>
            <a
              href={whatsappLink(config.whatsappNumber, orderWhatsAppMessage(order, config.pickupAddress))}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-md bg-[#25D366] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1ebe5a]"
            >
              <MessageCircle className="size-4" /> Send order on WhatsApp
            </a>
          </div>
        ) : (
          <StatusCard
            tone="pending"
            title={`Order ${ORDER_STATUS_LABEL[order.status].toLowerCase()}`}
            text={`Ordered via WhatsApp · Payment: ${PAYMENT_STATUS_LABEL[order.paymentStatus].toLowerCase()}`}
          />
        )
      ) : processing ? (
        <StatusCard
          tone="pending"
          title="Payment is still processing"
          text="This can take a few minutes for bank transfers. Refresh this page shortly."
        />
      ) : (
        <StatusCard
          tone="error"
          title="Payment not completed"
          text={gatewayMessage || "Your payment was not completed. You have not been charged."}
          action={showCustomer ? { href: "/checkout", label: "Try again" } : undefined}
        />
      )}

      <div className="rounded-xl bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-100 pb-5">
          <div>
            <p className="text-xs uppercase tracking-wide text-neutral-500">Order reference</p>
            <p className="font-mono text-lg font-bold">{order.reference}</p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-neutral-500">Date</p>
            <p className="font-medium">
              {order.createdAt.toLocaleString("en-NG", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Africa/Lagos",
              })}
            </p>
          </div>
        </div>

        <ul className="divide-y divide-neutral-100">
          {order.items.map((l) => (
            <li key={l.id} className="flex justify-between gap-4 py-3 text-sm">
              <span>
                {l.qty} × {l.name}
                {l.optionLabel && <span className="text-neutral-500"> ({l.optionLabel})</span>}
              </span>
              <span className="font-semibold">{formatNaira(l.unitPrice * l.qty)}</span>
            </li>
          ))}
        </ul>

        <dl className="mt-2 space-y-2 border-t border-neutral-100 pt-4 text-sm">
          <Row label="Subtotal" value={formatNaira(order.subtotal)} />
          <Row
            label={order.fulfillment === "PICKUP" ? "Pickup" : `Delivery (${order.zoneName ?? "Lagos"})`}
            value={order.deliveryFee ? formatNaira(order.deliveryFee) : "Free"}
          />
          <Row label="Total" value={formatNaira(order.total)} strong />
          <Row label="Order status" value={ORDER_STATUS_LABEL[order.status]} />
          {paid && order.paymentChannel && (
            <Row label="Paid via" value={order.paymentChannel.replace(/_/g, " ")} />
          )}
        </dl>

        {showCustomer && (
          <div className="mt-6 rounded-lg bg-canvas p-4 text-sm">
            <p className="font-semibold">
              {order.fulfillment === "DELIVERY" ? "Delivering to" : "Pickup"}
            </p>
            <p className="mt-1 text-neutral-600">
              {order.customerName} · {order.phone}
              <br />
              {order.fulfillment === "DELIVERY"
                ? `${order.address}, ${order.zoneName}`
                : config.pickupAddress || "We'll send the pickup address when we confirm."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className={strong ? "font-bold" : "text-neutral-600"}>{label}</dt>
      <dd className={strong ? "font-extrabold text-brand-600" : "font-medium capitalize"}>{value}</dd>
    </div>
  );
}

export function StatusCard({
  tone,
  title,
  text,
  action,
}: {
  tone: "success" | "pending" | "error";
  title: string;
  text: string;
  action?: { href: string; label: string };
}) {
  const Icon = tone === "success" ? CheckCircle2 : tone === "pending" ? Clock : XCircle;
  const color =
    tone === "success"
      ? "bg-emerald-50 text-emerald-700"
      : tone === "pending"
        ? "bg-amber-50 text-amber-700"
        : "bg-red-50 text-red-700";
  return (
    <div className="rounded-xl bg-white p-6 text-center shadow-sm sm:p-8">
      <span className={`mx-auto grid size-14 place-items-center rounded-full ${color}`}>
        <Icon className="size-7" />
      </span>
      <h2 className="mt-4 text-xl font-bold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-neutral-600">{text}</p>
      {action && (
        <Link href={action.href} className="btn-primary mt-5">
          {action.label}
        </Link>
      )}
    </div>
  );
}
