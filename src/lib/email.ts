import "server-only";
import { Resend } from "resend";
import { prisma } from "./db";
import { formatNaira } from "./products";

// New-order emails to every active admin, sent with Resend (resend.com).
// Switches on as soon as RESEND_API_KEY is set. EMAIL_FROM must use a domain you
// have verified in Resend, e.g. "Tedose Bakery <orders@yourdomain.com>".

let client: Resend | null = null;

export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY);

const FROM = () => process.env.EMAIL_FROM || "Tedose Bakery <onboarding@resend.dev>";

/** Send one email. Returns false (and logs) on failure instead of throwing. */
export async function sendEmail(msg: { to: string | string[]; subject: string; html: string; text: string }) {
  if (!emailEnabled()) {
    console.warn("[email] RESEND_API_KEY is not set; email not sent:", msg.subject);
    return false;
  }
  try {
    client ??= new Resend(process.env.RESEND_API_KEY);
    const { error } = await client.emails.send({ from: FROM(), ...msg });
    if (error) {
      console.error("[email] send failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] send failed:", err);
    return false;
  }
}

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Email all active admins about an order. Never throws: a failed email must not break checkout. */
export async function notifyAdminsOfOrder(orderId: string) {
  if (!emailEnabled()) return;
  try {
    const [order, admins] = await Promise.all([
      prisma.order.findUnique({ where: { id: orderId }, include: { items: true } }),
      prisma.adminUser.findMany({ where: { active: true }, select: { email: true } }),
    ]);
    // Skip placeholder addresses such as the seeded admin@tedose.local
    const to = admins.map((a) => a.email).filter((e) => !e.endsWith(".local"));
    if (!order || !to.length) return;

    const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "";
    const adminUrl = `${site}/admin/orders/${order.id}`;
    const how = order.paymentMethod === "PAYSTACK" ? "Paid online (Paystack)" : "WhatsApp order, awaiting payment";
    const where =
      order.fulfillment === "DELIVERY" ? `Delivery to ${order.address}, ${order.zoneName}` : "Pickup";

    const rows = order.items
      .map(
        (i) =>
          `<tr><td style="padding:4px 0">${i.qty} × ${esc(i.name)}${i.optionLabel ? ` (${esc(i.optionLabel)})` : ""}</td><td style="padding:4px 0;text-align:right">${formatNaira(i.unitPrice * i.qty)}</td></tr>`,
      )
      .join("");

    const html = `<div style="font-family:Arial,sans-serif;max-width:560px;color:#1d1320">
<h2 style="color:#7a2e93;margin:0 0 4px">New order ${esc(order.reference)}</h2>
<p style="margin:0 0 16px;color:#555">${esc(how)}</p>
<table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
<tr><td style="padding:8px 0 0;border-top:1px solid #eee">Subtotal</td><td style="padding:8px 0 0;border-top:1px solid #eee;text-align:right">${formatNaira(order.subtotal)}</td></tr>
<tr><td>${order.fulfillment === "DELIVERY" ? "Delivery" : "Pickup"}</td><td style="text-align:right">${order.deliveryFee ? formatNaira(order.deliveryFee) : "Free"}</td></tr>
<tr><td style="font-weight:bold">Total</td><td style="text-align:right;font-weight:bold">${formatNaira(order.total)}</td></tr>
</table>
<p style="font-size:14px;margin:16px 0 0"><strong>${esc(order.customerName)}</strong> · ${esc(order.phone)}${order.email ? ` · ${esc(order.email)}` : ""}<br>${esc(where)}${order.notes ? `<br>Notes: ${esc(order.notes)}` : ""}</p>
${site ? `<p style="margin:24px 0 0"><a href="${esc(adminUrl)}" style="background:#7a2e93;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-size:14px">Open order</a></p>` : ""}
</div>`;

    const text = [
      `New order ${order.reference} (${how})`,
      ...order.items.map((i) => `${i.qty} x ${i.name}${i.optionLabel ? ` (${i.optionLabel})` : ""}: ${formatNaira(i.unitPrice * i.qty)}`),
      `Total: ${formatNaira(order.total)}`,
      `${order.customerName}, ${order.phone}`,
      where,
      ...(order.notes ? [`Notes: ${order.notes}`] : []),
      ...(site ? [adminUrl] : []),
    ].join("\n");

    await sendEmail({
      to,
      subject: `New order ${order.reference} · ${formatNaira(order.total)} · ${order.fulfillment === "DELIVERY" ? "Delivery" : "Pickup"}`,
      html,
      text,
    });
  } catch (err) {
    console.error("[email] new-order email failed:", err);
  }
}
