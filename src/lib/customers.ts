import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "./db";
import { esc, sendEmail } from "./email";
import { toWhatsAppNumber } from "./orders";
import type { CustomerTokenPurpose } from "@/generated/prisma/enums";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Customers sign in with an email or a phone number. Phones are stored as 2348031234567. */
export function normalizeIdentifier(raw: string) {
  const v = raw.trim().slice(0, 200);
  if (v.includes("@")) {
    const email = v.toLowerCase();
    return EMAIL_RE.test(email) ? { kind: "email" as const, value: email } : null;
  }
  const phone = toWhatsAppNumber(v);
  return phone.length >= 10 && phone.length <= 15 ? { kind: "phone" as const, value: phone } : null;
}

export const normalizeEmail = (raw: string) => {
  const e = raw.trim().toLowerCase().slice(0, 200);
  return EMAIL_RE.test(e) ? e : null;
};

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

const TOKEN_TTL_MS: Record<CustomerTokenPurpose, number> = {
  LOGIN: 30 * 60 * 1000,
  RESET_PASSWORD: 60 * 60 * 1000,
};
/** Emails of each kind we'll send to one address per hour. */
const MAX_LINKS_PER_HOUR = 5;

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000";
}

/**
 * Email a one-time sign-in or password-reset link. Always behaves the same
 * whether or not an account exists, so the form can't be used to find customers.
 */
export async function sendCustomerLink(email: string, purpose: CustomerTokenPurpose) {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await prisma.customerToken.count({ where: { email, purpose, createdAt: { gte: since } } });
  if (recent >= MAX_LINKS_PER_HOUR) return;

  const customer = await prisma.customer.findUnique({ where: { email } });
  // Resets only make sense for existing accounts; sign-in links create the account on first use.
  if (purpose === "RESET_PASSWORD" && !customer) return;

  const token = randomBytes(32).toString("base64url");
  await prisma.customerToken.create({
    data: {
      tokenHash: hash(token),
      purpose,
      email,
      customerId: customer?.id,
      expiresAt: new Date(Date.now() + TOKEN_TTL_MS[purpose]),
    },
  });

  const login = purpose === "LOGIN";
  const url = `${siteUrl()}/account/${login ? "verify" : "reset"}?token=${token}`;
  const action = login ? "Sign in to Tedose Bakery" : "Reset your password";
  const note = login
    ? "This link works once and expires in 30 minutes."
    : "This link works once and expires in 1 hour. If you didn't ask to reset your password, you can ignore this email.";

  await sendEmail({
    to: email,
    subject: action,
    text: `${action}: ${url}\n\n${note}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;color:#1d1320">
<h2 style="color:#7a2e93;margin:0 0 12px">${action}</h2>
<p style="margin:0 0 20px;font-size:14px">${login ? "Tap the button to sign in and see your orders." : "Tap the button to choose a new password."}</p>
<p><a href="${esc(url)}" style="background:#7a2e93;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-size:14px;display:inline-block">${action}</a></p>
<p style="margin:20px 0 0;font-size:12px;color:#777">${note}</p>
</div>`,
  });
}

/**
 * Check a one-time token without using it up (for showing the confirm page).
 */
export async function peekCustomerToken(token: string, purpose: CustomerTokenPurpose) {
  if (!token) return null;
  const row = await prisma.customerToken.findUnique({ where: { tokenHash: hash(token) } });
  if (!row || row.purpose !== purpose || row.usedAt || row.expiresAt < new Date()) return null;
  return row;
}

/**
 * Use up a one-time token. Proves the customer owns the email, so it marks the
 * email verified. LOGIN tokens create the account if needed.
 */
export async function consumeCustomerToken(token: string, purpose: CustomerTokenPurpose) {
  const row = await peekCustomerToken(token, purpose);
  if (!row) return null;
  // Mark used first; the count check stops two requests using the same link.
  const { count } = await prisma.customerToken.updateMany({
    where: { id: row.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  if (!count) return null;

  return prisma.customer.upsert({
    where: { email: row.email },
    update: { emailVerified: new Date(), lastLoginAt: new Date() },
    create: { email: row.email, emailVerified: new Date(), lastLoginAt: new Date() },
  });
}

