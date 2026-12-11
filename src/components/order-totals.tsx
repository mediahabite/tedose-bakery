import { formatNaira } from "@/lib/products";

/**
 * @param delivery fee in Naira, 0 for free, or null when it isn't known yet
 * @param deliveryNote label shown instead of a price when delivery is null
 */
export function OrderTotals({
  subtotal,
  delivery,
  deliveryLabel = "Delivery",
  deliveryNote = "Calculated at checkout",
  hint,
}: {
  subtotal: number;
  delivery: number | null;
  deliveryLabel?: string;
  deliveryNote?: string;
  hint?: string | null;
}) {
  return (
    <dl className="mt-4 space-y-3 text-sm">
      <div className="flex justify-between">
        <dt className="text-neutral-600">Subtotal</dt>
        <dd className="font-semibold">{formatNaira(subtotal)}</dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt className="text-neutral-600">{deliveryLabel}</dt>
        <dd className={delivery === null ? "text-right text-neutral-500" : "font-semibold"}>
          {delivery === null ? deliveryNote : delivery ? formatNaira(delivery) : "Free"}
        </dd>
      </div>
      {hint && <p className="rounded-md bg-brand-50 px-3 py-2 text-xs text-brand-700">{hint}</p>}
      <div className="flex justify-between border-t border-neutral-100 pt-3 text-base">
        <dt className="font-bold">Total</dt>
        <dd className="font-extrabold text-brand-600">{formatNaira(subtotal + (delivery ?? 0))}</dd>
      </div>
    </dl>
  );
}
