import { FREE_DELIVERY_THRESHOLD, deliveryFee, formatNaira } from "@/lib/products";

export function OrderTotals({ subtotal }: { subtotal: number }) {
  const delivery = deliveryFee(subtotal);
  return (
    <dl className="mt-4 space-y-3 text-sm">
      <div className="flex justify-between">
        <dt className="text-neutral-600">Subtotal</dt>
        <dd className="font-semibold">{formatNaira(subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-neutral-600">Delivery</dt>
        <dd className="font-semibold">{delivery ? formatNaira(delivery) : "Free"}</dd>
      </div>
      {delivery > 0 && (
        <p className="rounded-md bg-brand-50 px-3 py-2 text-xs text-brand-700">
          Add {formatNaira(FREE_DELIVERY_THRESHOLD - subtotal)} more for free delivery.
        </p>
      )}
      <div className="flex justify-between border-t border-neutral-100 pt-3 text-base">
        <dt className="font-bold">Total</dt>
        <dd className="font-extrabold text-brand-600">{formatNaira(subtotal + delivery)}</dd>
      </div>
    </dl>
  );
}
