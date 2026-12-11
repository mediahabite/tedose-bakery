"use server";

import bcrypt from "bcryptjs";
import { AuthError, CredentialsSignin } from "next-auth";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { customerSignIn, customerSignOut } from "@/customer-auth";
import { prisma } from "@/lib/db";
import { getCurrentCustomer } from "@/lib/customer-session";
import { consumeCustomerToken, normalizeEmail, sendCustomerLink } from "@/lib/customers";
import { toWhatsAppNumber } from "@/lib/orders";
import { Prisma } from "@/generated/prisma/client";

export type FormState = { ok?: string; error?: string; at: number } | null;

const ok = (message: string): FormState => ({ ok: message, at: Date.now() });
const fail = (message: string): FormState => ({ error: message, at: Date.now() });
const text = (fd: FormData, key: string, max = 300) => String(fd.get(key) ?? "").trim().slice(0, max);

/** Only allow redirects back into our own site. */
function safeNext(fd: FormData) {
  const next = text(fd, "next", 200);
  return next.startsWith("/") && !next.startsWith("//") ? next : "/account";
}

function signInError(err: unknown): FormState {
  if (err instanceof CredentialsSignin && err.code === "rate_limited") {
    return fail("Too many failed attempts. Try again in 15 minutes, or use a sign-in link.");
  }
  if (err instanceof AuthError) return fail("Incorrect phone/email or password.");
  throw err; // includes the redirect thrown on success
}

export async function signInWithPassword(_: FormState, fd: FormData): Promise<FormState> {
  try {
    await customerSignIn("password", {
      identifier: text(fd, "identifier", 200),
      password: String(fd.get("password") ?? ""),
      redirectTo: safeNext(fd),
    });
    return null;
  } catch (err) {
    return signInError(err);
  }
}

export async function signInWithGoogle(fd: FormData) {
  await customerSignIn("google", { redirectTo: safeNext(fd) });
}

export async function requestSignInLink(_: FormState, fd: FormData): Promise<FormState> {
  const email = normalizeEmail(text(fd, "email", 200));
  if (!email) return fail("Please enter a valid email address.");
  await sendCustomerLink(email, "LOGIN");
  return ok(`If that address can receive email, a sign-in link is on its way to ${email}. It expires in 30 minutes.`);
}

/** The emailed link opens a confirm page; this runs when the customer taps "Sign in". */
export async function signInWithLink(fd: FormData) {
  try {
    await customerSignIn("email-link", { token: text(fd, "token", 100), redirectTo: "/account" });
  } catch (err) {
    if (err instanceof AuthError) redirect("/account/login?error=link_invalid");
    throw err;
  }
}

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const name = text(fd, "name", 120);
  const phone = toWhatsAppNumber(text(fd, "phone", 30));
  const rawEmail = text(fd, "email", 200);
  const email = rawEmail ? normalizeEmail(rawEmail) : null;
  const password = String(fd.get("password") ?? "");

  if (!name) return fail("Please enter your name.");
  if (phone.length < 10 || phone.length > 15) return fail("Please enter a valid phone number.");
  if (rawEmail && !email) return fail("Please enter a valid email address, or leave it empty.");
  if (password.length < 8) return fail("Your password must be at least 8 characters.");
  if (password.length > 200) return fail("That password is too long.");

  try {
    await prisma.customer.create({
      data: { name, phone, email, passwordHash: await bcrypt.hash(password, 12) },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return fail("An account already uses that phone number or email. Sign in instead, or reset your password.");
    }
    throw err;
  }

  try {
    await customerSignIn("password", { identifier: phone, password, redirectTo: safeNext(fd) });
    return null;
  } catch (err) {
    return signInError(err);
  }
}

export async function requestPasswordReset(_: FormState, fd: FormData): Promise<FormState> {
  const email = normalizeEmail(text(fd, "email", 200));
  if (!email) return fail("Please enter the email address on your account.");
  await sendCustomerLink(email, "RESET_PASSWORD");
  return ok(`If ${email} has an account, we've emailed a link to reset the password. It expires in 1 hour.`);
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get("password") ?? "");
  if (password.length < 8) return fail("Your password must be at least 8 characters.");
  if (password.length > 200) return fail("That password is too long.");
  if (password !== String(fd.get("confirm") ?? "")) return fail("The passwords don't match.");

  const customer = await consumeCustomerToken(text(fd, "token", 100), "RESET_PASSWORD");
  if (!customer) return fail("This reset link has expired or was already used. Request a new one.");

  await prisma.customer.update({
    where: { id: customer.id },
    data: { passwordHash: await bcrypt.hash(password, 12) },
  });
  redirect("/account/login?reset=1");
}

export async function signOutCustomer() {
  await customerSignOut({ redirectTo: "/" });
}

// ─── signed-in customer ──────────────────────────────────────────────────────

async function requireCustomer() {
  const c = await getCurrentCustomer();
  if (!c) redirect("/account/login");
  return c;
}

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireCustomer();
  const name = text(fd, "name", 120);
  const phoneRaw = text(fd, "phone", 30);
  const phone = phoneRaw ? toWhatsAppNumber(phoneRaw) : null;
  const rawEmail = text(fd, "email", 200);
  const email = rawEmail ? normalizeEmail(rawEmail) : null;
  const zoneId = text(fd, "zoneId", 40) || null;

  if (!name) return fail("Please enter your name.");
  if (phone && (phone.length < 10 || phone.length > 15)) return fail("Please enter a valid phone number.");
  if (rawEmail && !email) return fail("Please enter a valid email address.");
  if (!email && !phone) return fail("Keep at least a phone number or an email so you can sign in.");
  if (zoneId && !(await prisma.deliveryZone.findUnique({ where: { id: zoneId } }))) {
    return fail("Please choose a delivery area from the list.");
  }

  try {
    await prisma.customer.update({
      where: { id: me.id },
      data: {
        name,
        phone,
        email,
        // A new email must be proved again before its guest orders appear here.
        ...(email !== me.email && { emailVerified: null }),
        address: text(fd, "address", 400) || null,
        zoneId,
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return fail("Another account already uses that phone number or email.");
    }
    throw err;
  }
  refresh();
  return ok("Your details are saved.");
}

export async function changeCustomerPassword(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireCustomer();
  const current = String(fd.get("currentPassword") ?? "");
  const next = String(fd.get("newPassword") ?? "");
  if (next.length < 8) return fail("Your new password must be at least 8 characters.");
  if (next.length > 200) return fail("That password is too long.");
  if (next !== String(fd.get("confirmPassword") ?? "")) return fail("The new passwords don't match.");
  if (me.passwordHash && !(await bcrypt.compare(current, me.passwordHash))) {
    return fail("Your current password is incorrect.");
  }
  if (!me.phone && !me.email) return fail("Add a phone number or email first, so you have something to sign in with.");

  await prisma.customer.update({ where: { id: me.id }, data: { passwordHash: await bcrypt.hash(next, 12) } });
  refresh();
  return ok("Password saved.");
}
