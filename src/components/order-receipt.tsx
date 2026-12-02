import Link from "next/link";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { formatNaira } from "@/lib/products";
import { verifyTransaction, type OrderMetadata, type VerifyData } from "@/lib/paystack";
import { ClearCartOnSuccess } from "./clear-cart";

/** Server component: looks a reference up on Paystack and renders the order. */
export async function OrderReceipt({
  reference,
  clearCart = false,
  showCustomer = false,
}: {
  reference: string;
  /** Empty the browser cart once payment is confirmed (checkout return page). */
  clearCart?: boolean;
  /** Show name/phone/address. Only on the checkout return page, not public lookups. */
  showCustomer?: boolean;
}) {
  let tx: VerifyData | null = null;
  try {
    tx = (await verifyTransaction(reference)).data;
  } catch (err) {
    console.error("[paystack] verify failed:", err);
  }

  if (!tx) {
    return (
      <StatusCard
        tone="error"
        title="We couldn't find that order"
        text="Double-check your order reference (it looks like TDS-XXXXXXX-XXXXXX) and try again."
      />
    );
  }

  const meta = tx.metadata && typeof tx.metadata === "object" ? (tx.metadata as OrderMetadata) : null;
  const paid = tx.status === "success";
  const pending = tx.status === "ongoing" || tx.status === "pending";

  return (
    <div className="space-y-6">
      {paid && clearCart && <ClearCartOnSuccess />}
      {paid ? (
        <StatusCard
          tone="success"
          title="Payment successful — thank you!"
          text="Our bakers have your order. We'll call you when it's on the way."
        />
      ) : pending ? (
        <StatusCard
          tone="pending"
          title="Payment is still processing"
          text="This can take a few minutes for bank transfers. Refresh this page shortly."
        />
      ) : (
        <StatusCard
          tone="error"
          title={`Payment ${tx.status}`}
          text={tx.gateway_response || "Your payment was not completed. You have not been charged."}
          action={{ href: "/checkout", label: "Try again" }}
        />
      )}

      <div className="rounded-xl bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-100 pb-5">
          <div>
            <p className="text-xs uppercase tracking-wide text-neutral-500">Order reference</p>
            <p className="font-mono text-lg font-bold">{tx.reference}</p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-neutral-500">Date</p>
            <p className="font-medium">
              {new Date(tx.paid_at ?? tx.created_at).toLocaleString("en-NG", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          </div>
        </div>

        {meta?.items?.length ? (
          <ul className="divide-y divide-neutral-100">
            {meta.items.map((l, i) => (
              <li key={i} className="flex justify-between gap-4 py-3 text-sm">
                <span>
                  {l.qty} × {l.name}
                  {l.option && <span className="text-neutral-500"> ({l.option})</span>}
                </span>
                <span className="font-semibold">{formatNaira(l.unitPrice * l.qty)}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <dl className="mt-2 space-y-2 border-t border-neutral-100 pt-4 text-sm">
          {meta && (
            <>
              <Row label="Subtotal" value={formatNaira(meta.subtotal)} />
              <Row label="Delivery" value={meta.delivery ? formatNaira(meta.delivery) : "Free"} />
            </>
          )}
          <Row label="Total" value={formatNaira(tx.amount / 100)} strong />
          {paid && <Row label="Paid via" value={tx.channel.replace(/_/g, " ")} />}
        </dl>

        {meta && showCustomer && (
          <div className="mt-6 rounded-lg bg-canvas p-4 text-sm">
            <p className="font-semibold">Delivering to</p>
            <p className="mt-1 text-neutral-600">
              {meta.customer_name} · {meta.phone}
              <br />
              {meta.address}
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
