import { verifyWebhookSignature } from "@/lib/paystack";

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

  const event = JSON.parse(raw) as {
    event: string;
    data: { reference: string; amount: number; status: string; customer?: { email?: string } };
  };

  switch (event.event) {
    case "charge.success":
      // TODO: persist the order (e.g. database) and notify the kitchen / send a receipt.
      // Make this idempotent — Paystack may deliver the same event more than once.
      console.info(
        `[paystack] payment confirmed ref=${event.data.reference} amount=₦${event.data.amount / 100}`,
      );
      break;
    default:
      console.info(`[paystack] unhandled event ${event.event}`);
  }

  // Acknowledge quickly; Paystack retries on non-200 responses.
  return new Response("ok", { status: 200 });
}
