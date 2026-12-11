import "server-only";
import bcrypt from "bcryptjs";
import { customerSignIn } from "@/customer-auth";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "./db";
import { normalizeEmail } from "./customers";
import { CheckoutError, toWhatsAppNumber } from "./orders";

/**
 * "Create an account" ticked at checkout: make the account from the checkout
 * details and sign the customer in. Returns null when not requested. Runs
 * before the order is saved, so a problem here never leaves a half-made order.
 */
export async function createAccountAtCheckout(body: unknown) {
  const b = (body ?? {}) as { createAccount?: { password?: unknown }; customer?: Record<string, unknown> };
  const password = typeof b.createAccount?.password === "string" ? b.createAccount.password : null;
  if (password === null) return null;

  const name = String(b.customer?.name ?? "").trim().slice(0, 120);
  const phone = toWhatsAppNumber(String(b.customer?.phone ?? ""));
  const rawEmail = String(b.customer?.email ?? "").trim();
  const email = rawEmail ? normalizeEmail(rawEmail) : null;

  if (password.length < 8) throw new CheckoutError("Your account password must be at least 8 characters.");
  if (password.length > 200) throw new CheckoutError("That password is too long.");
  if (!name || phone.length < 10 || phone.length > 15) {
    throw new CheckoutError("Please enter your name and a valid phone number.");
  }

  let customer;
  try {
    customer = await prisma.customer.create({
      data: { name, phone, email, passwordHash: await bcrypt.hash(password, 12) },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new CheckoutError(
        "You already have an account with this phone number or email. Sign in first, or untick “Create an account”.",
      );
    }
    throw err;
  }

  // Sets the customer's session cookie on this response.
  await customerSignIn("password", { identifier: phone, password, redirect: false });
  return customer;
}

/** Save the delivery details of a signed-in customer's order for next time, if they have none yet. */
export async function rememberDeliveryDetails(
  customerId: string,
  order: { fulfillment: string; address: string | null; zoneId: string | null; customerName: string },
) {
  const c = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!c) return;
  await prisma.customer.update({
    where: { id: customerId },
    data: {
      name: c.name ?? order.customerName,
      ...(order.fulfillment === "DELIVERY" && !c.address && { address: order.address, zoneId: order.zoneId }),
    },
  });
}
