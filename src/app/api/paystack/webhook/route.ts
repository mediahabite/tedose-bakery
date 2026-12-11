import { verifyWebhookSignature } from "@/lib/paystack";
import { syncPaystackPayment } from "@/lib/orders";

/**
 * Paystack webhook. Set this URL in Paystack Dashboard → Settings → API Keys & Webhooks:
 *   https://<your-domain>/api/paystack/webhook
 *
 * Paystack signs every event with HMAC-SHA512 of the raw body using your secret key.
 * The webhook is the source of truth for fulfilment: it fires even if the customer
 * closes the browser before returning to /checkout/verify.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const valid = await verifyWebhookSignature(raw, request.headers.get("x-paystack-signature"));
  if (!valid) {
    return new Response("Invalid signature", { status: 401 });
  }

  const event = JSON.parse(raw) as { event: string; data: { reference: string } };

  if (event.event === "charge.success") {
    // Re-verify with Paystack's API and mark the order paid. Idempotent, because
    // Paystack can deliver the same event more than once.
    await syncPaystackPayment(event.data.reference);
  }

  // Acknowledge quickly; Paystack retries on non-200 responses.
  return new Response("ok", { status: 200 });
}
