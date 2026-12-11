import "server-only";
import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { prisma } from "./db";
import { notifyAdminsOfOrder } from "./email";
import { getStoreConfig } from "./catalog";
import { verifyTransaction, type VerifyData } from "./paystack";
import { deliveryFee, formatNaira } from "./products";
import type { Prisma } from "@/generated/prisma/client";

export type PaymentMethod = "PAYSTACK" | "WHATSAPP";

export class CheckoutError extends Error {}

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function newReference() {
  return `TDS-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

/** Normalise a Nigerian phone number to international digits for wa.me links: 0803… → 234803… */
export function toWhatsAppNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 11) return `234${digits.slice(1)}`;
  return digits;
}

export function whatsappLink(phone: string, text?: string) {
  const n = toWhatsAppNumber(phone);
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/**
 * Validate a checkout submission, re-price everything from the database (the
 * browser never sets prices) and save the order as PENDING / UNPAID.
 */
export async function createOrder(body: unknown, opts: { customerId?: string } = {}) {
  const b = (body ?? {}) as Record<string, unknown>;
  const customer = (b.customer ?? {}) as Record<string, unknown>;
  const name = str(customer.name, 120);
  const phone = str(customer.phone, 30);
  const email = str(customer.email, 200).toLowerCase();
  const notes = str(customer.notes, 500);
  const address = str(b.address, 400);
  const fulfillment = b.fulfillment === "PICKUP" ? "PICKUP" : b.fulfillment === "DELIVERY" ? "DELIVERY" : null;
  const paymentMethod: PaymentMethod | null =
    b.paymentMethod === "PAYSTACK" ? "PAYSTACK" : b.paymentMethod === "WHATSAPP" ? "WHATSAPP" : null;
  const items = Array.isArray(b.items) ? (b.items as Record<string, unknown>[]) : [];

  const config = await getStoreConfig();

  if (!name || phone.replace(/\D/g, "").length < 10) {
    throw new CheckoutError("Please enter your name and a valid phone number.");
  }
  if (!paymentMethod) throw new CheckoutError("Please choose how you'd like to pay.");
  if (paymentMethod === "PAYSTACK" && !config.paystackEnabled) {
    throw new CheckoutError("Online payment isn't available right now. Please order on WhatsApp.");
  }
  if (paymentMethod === "WHATSAPP" && !config.whatsappNumber) {
    throw new CheckoutError("WhatsApp ordering isn't available right now. Please pay online.");
  }
  if (email && !EMAIL_RE.test(email)) throw new CheckoutError("Please enter a valid email address.");
  if (paymentMethod === "PAYSTACK" && !email) {
    throw new CheckoutError("Please enter your email address for your payment receipt.");
  }

  if (!fulfillment) throw new CheckoutError("Please choose pickup or delivery.");
  if (fulfillment === "PICKUP" && !config.pickupEnabled) {
    throw new CheckoutError("Pickup isn't available right now.");
  }
  if (fulfillment === "DELIVERY" && !config.deliveryEnabled) {
    throw new CheckoutError("Delivery isn't available right now.");
  }

  let zone: { id: string; name: string; fee: number } | null = null;
  if (fulfillment === "DELIVERY") {
    zone = config.zones.find((z) => z.id === b.zoneId) ?? null;
    if (!zone) throw new CheckoutError("Please choose your delivery area.");
    if (!address) throw new CheckoutError("Please enter your delivery address.");
  }

  if (items.length === 0) throw new CheckoutError("Your cart is empty.");
  if (items.length > 50) throw new CheckoutError("Too many items in one order.");

  const productIds = [...new Set(items.map((i) => i.productId).filter((id) => typeof id === "string"))] as string[];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, active: true },
    include: { options: true },
  });

  const lines: Prisma.OrderItemCreateWithoutOrderInput[] = [];
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    const qty = Number(item.qty);
    if (!product) throw new CheckoutError("An item in your cart is no longer available. Please review your cart.");
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) throw new CheckoutError("Invalid quantity in cart.");

    let unitPrice = product.price;
    let optionLabel: string | null = null;
    if (product.options.length) {
      const option = product.options.find((o) => o.id === item.optionId);
      if (!option) throw new CheckoutError(`Please choose an option for ${product.name}.`);
      unitPrice = option.price;
      optionLabel = option.label;
    } else if (item.optionId) {
      throw new CheckoutError(`${product.name} has changed. Please re-add it to your cart.`);
    }
    lines.push({ product: { connect: { id: product.id } }, name: product.name, optionLabel, unitPrice, qty });
  }

  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const delivery = deliveryFee(subtotal, fulfillment, zone?.fee ?? 0, config.freeDeliveryThreshold);

  return prisma.order.create({
    data: {
      reference: newReference(),
      customer: opts.customerId ? { connect: { id: opts.customerId } } : undefined,
      customerName: name,
      phone,
      email: email || null,
      notes: notes || null,
      fulfillment,
      zone: zone ? { connect: { id: zone.id } } : undefined,
      zoneName: zone?.name ?? null,
      address: fulfillment === "DELIVERY" ? address : null,
      subtotal,
      deliveryFee: delivery,
      total: subtotal + delivery,
      paymentMethod,
      items: { create: lines },
    },
    include: { items: true },
  });
}

export type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

export function getOrderByReference(reference: string) {
  return prisma.order.findUnique({ where: { reference }, include: { items: true } });
}

/** The pre-filled WhatsApp message a customer sends to the bakery. */
export function orderWhatsAppMessage(order: OrderWithItems, pickupAddress?: string) {
  const lines = [
    "Hello Tedose Bakery! I'd like to place an order.",
    "",
    `*Order ref:* ${order.reference}`,
    "",
    ...order.items.map(
      (i) =>
        `• ${i.qty} × ${i.name}${i.optionLabel ? ` (${i.optionLabel})` : ""} — ${formatNaira(i.unitPrice * i.qty)}`,
    ),
    "",
    `Subtotal: ${formatNaira(order.subtotal)}`,
    order.fulfillment === "DELIVERY"
      ? `Delivery (${order.zoneName}): ${order.deliveryFee ? formatNaira(order.deliveryFee) : "Free"}`
      : "Pickup: Free",
    `*Total: ${formatNaira(order.total)}*`,
    "",
    `Name: ${order.customerName}`,
    `Phone: ${order.phone}`,
    order.fulfillment === "DELIVERY"
      ? `Deliver to: ${order.address}, ${order.zoneName}`
      : `I'll pick up${pickupAddress ? ` at ${pickupAddress}` : ""}`,
    ...(order.notes ? [`Notes: ${order.notes}`] : []),
  ];
  return lines.join("\n");
}

/**
 * Check an unpaid Paystack order against Paystack and record the payment. Safe to
 * call repeatedly (verify page refreshes, duplicate webhooks): only the first
 * successful call changes anything.
 */
export async function syncPaystackPayment(reference: string) {
  let tx: VerifyData | null = null;
  try {
    tx = (await verifyTransaction(reference)).data;
  } catch (err) {
    console.error(`[paystack] verify failed for ${reference}:`, err);
    return { tx: null };
  }

  const order = await prisma.order.findUnique({ where: { reference } });
  if (!order || order.paymentMethod !== "PAYSTACK") return { tx };

  if (tx.status === "success") {
    if (tx.currency !== "NGN" || tx.amount !== order.total * 100) {
      console.error(
        `[paystack] amount mismatch for ${reference}: paid ${tx.amount} ${tx.currency}, expected ${order.total * 100} NGN`,
      );
      return { tx };
    }
    const { count: newlyPaid } = await prisma.order.updateMany({
      where: { reference, paymentStatus: { not: "PAID" } },
      data: {
        paymentStatus: "PAID",
        paidAt: tx.paid_at ? new Date(tx.paid_at) : new Date(),
        paymentChannel: tx.channel,
      },
    });
    await prisma.order.updateMany({
      where: { reference, status: "PENDING" },
      data: { status: "CONFIRMED" },
    });
    // Only the call that actually recorded the payment emails the admins.
    if (newlyPaid) after(() => notifyAdminsOfOrder(order.id));
  } else if (tx.status === "failed") {
    await prisma.order.updateMany({
      where: { reference, paymentStatus: "UNPAID" },
      data: { paymentStatus: "FAILED" },
    });
  }
  return { tx };
}

export { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "./order-labels";
