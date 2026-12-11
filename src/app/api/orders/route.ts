import { after } from "next/server";
import { notifyAdminsOfOrder } from "@/lib/email";
import { initializeTransaction } from "@/lib/paystack";
import { CheckoutError, createOrder } from "@/lib/orders";
import { prisma } from "@/lib/db";
import { getCurrentCustomer } from "@/lib/customer-session";
import { createAccountAtCheckout, rememberDeliveryDetails } from "@/lib/checkout-account";

/**
 * Checkout. Saves the order, then either:
 *  - PAYSTACK: starts a Paystack transaction and returns its hosted checkout URL
 *  - WHATSAPP: returns the confirmation page, which links to WhatsApp with the order pre-filled
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  let order;
  try {
    // Signed-in customers get the order saved to their account; guests can
    // create an account as part of checkout.
    const customer = (await getCurrentCustomer()) ?? (await createAccountAtCheckout(body));
    order = await createOrder(body, { customerId: customer?.id });
    if (customer) await rememberDeliveryDetails(customer.id, order);
  } catch (err) {
    if (err instanceof CheckoutError) {
      return Response.json({ error: err.message }, { status: 400 });
    }
    console.error("[checkout] could not create order:", err);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || new URL(request.url).origin;
  const confirmUrl = `/checkout/verify?reference=${encodeURIComponent(order.reference)}`;

  if (order.paymentMethod === "WHATSAPP") {
    // Paystack orders email the admins once payment is confirmed instead.
    after(() => notifyAdminsOfOrder(order.id));
    return Response.json({ reference: order.reference, redirectUrl: confirmUrl });
  }

  try {
    const { data } = await initializeTransaction({
      email: order.email!,
      amount: order.total * 100, // Paystack expects kobo
      reference: order.reference,
      callback_url: `${origin}/checkout/verify`,
      metadata: {
        order_id: order.id,
        // Shown on the transaction page of the Paystack dashboard
        custom_fields: [
          { display_name: "Customer", variable_name: "customer_name", value: order.customerName },
          { display_name: "Phone", variable_name: "phone", value: order.phone },
          {
            display_name: "Fulfilment",
            variable_name: "fulfillment",
            value:
              order.fulfillment === "DELIVERY" ? `Delivery: ${order.address}, ${order.zoneName}` : "Pickup",
          },
        ],
      },
    });
    return Response.json({ reference: order.reference, redirectUrl: data.authorization_url });
  } catch (err) {
    console.error("[paystack] initialize failed:", err);
    await prisma.order.update({ where: { id: order.id }, data: { paymentStatus: "FAILED", status: "CANCELLED" } });
    return Response.json(
      { error: "We couldn't reach the payment gateway. Please try again shortly." },
      { status: 502 },
    );
  }
}
