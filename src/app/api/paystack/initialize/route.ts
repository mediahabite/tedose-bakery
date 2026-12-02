import { randomBytes } from "node:crypto";
import { deliveryFee, getProductById, unitPrice } from "@/lib/products";
import { initializeTransaction, type OrderLine, type OrderMetadata } from "@/lib/paystack";

type Body = {
  customer?: {
    name?: unknown;
    email?: unknown;
    phone?: unknown;
    address?: unknown;
    notes?: unknown;
  };
  items?: { productId?: unknown; optionId?: unknown; qty?: unknown }[];
};

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function bad(error: string, status = 400) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  let body: Body;
  try {
    body = await request.json();
  } catch {
    return bad("Invalid request body.");
  }

  const name = str(body.customer?.name, 120);
  const email = str(body.customer?.email, 200);
  const phone = str(body.customer?.phone, 30);
  const address = str(body.customer?.address, 400);
  const notes = str(body.customer?.notes, 400);

  if (!name || !phone || !address) return bad("Please fill in your name, phone and address.");
  if (!EMAIL_RE.test(email)) return bad("Please enter a valid email address.");
  if (!Array.isArray(body.items) || body.items.length === 0) return bad("Your cart is empty.");
  if (body.items.length > 50) return bad("Too many items in one order.");

  // Never trust prices from the browser: rebuild the order from the catalog.
  const lines: OrderLine[] = [];
  for (const item of body.items) {
    const product = typeof item.productId === "string" ? getProductById(item.productId) : undefined;
    const optionId = typeof item.optionId === "string" ? item.optionId : undefined;
    const qty = Number(item.qty);
    if (!product) return bad("An item in your cart is no longer available.");
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) return bad("Invalid quantity in cart.");
    const price = unitPrice(product, optionId);
    if (price === undefined) return bad(`Please choose an option for ${product.name}.`);
    lines.push({
      id: product.id,
      name: product.name,
      option: product.options?.find((o) => o.id === optionId)?.label,
      qty,
      unitPrice: price,
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const delivery = deliveryFee(subtotal);
  const total = subtotal + delivery;

  const reference = `TDS-${Date.now().toString(36).toUpperCase()}-${randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || new URL(request.url).origin;

  const metadata: OrderMetadata & { custom_fields: unknown[] } = {
    customer_name: name,
    phone,
    address,
    notes: notes || undefined,
    items: lines,
    subtotal,
    delivery,
    // Shown on the transaction page of the Paystack dashboard
    custom_fields: [
      { display_name: "Customer", variable_name: "customer_name", value: name },
      { display_name: "Phone", variable_name: "phone", value: phone },
      { display_name: "Delivery address", variable_name: "address", value: address },
    ],
  };

  try {
    const { data } = await initializeTransaction({
      email,
      amount: total * 100, // Paystack expects kobo
      reference,
      callback_url: `${origin}/checkout/verify`,
      metadata,
    });
    return Response.json({ authorizationUrl: data.authorization_url, reference: data.reference });
  } catch (err) {
    console.error("[paystack] initialize failed:", err);
    return bad("We couldn't reach the payment gateway. Please try again shortly.", 502);
  }
}
