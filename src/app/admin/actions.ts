"use server";

import bcrypt from "bcryptjs";
import { AuthError, CredentialsSignin } from "next-auth";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { googleEnabled, signIn, signOut } from "@/auth";
import { requireAdmin } from "@/lib/admin-auth";
import { TAGS } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/products";
import { isAllowedImageUrl, uploadImage, UploadError } from "@/lib/storage";
import { Prisma } from "@/generated/prisma/client";
import type { OrderStatus, PaymentStatus } from "@/generated/prisma/enums";
import type { ActionState } from "./_components/action-form";

// ─── helpers ─────────────────────────────────────────────────────────────────

const text = (fd: FormData, key: string, max = 500) =>
  String(fd.get(key) ?? "")
    .trim()
    .slice(0, max);

/** Parse a Naira amount like "12,500". Returns null when empty, NaN when invalid. */
function naira(fd: FormData, key: string) {
  const raw = text(fd, key, 20).replace(/[₦,\s]/g, "");
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= 100_000_000 ? n : NaN;
}

const checked = (fd: FormData, key: string) => fd.get(key) === "on";

function isUniqueError(err: unknown) {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

const ok = (message: string): ActionState => ({ ok: message, at: Date.now() });
const fail = (message: string): ActionState => ({ error: message, at: Date.now() });

// ─── auth ────────────────────────────────────────────────────────────────────

export async function loginWithPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await signIn("credentials", {
      email: text(fd, "email", 200),
      password: String(fd.get("password") ?? ""),
      redirectTo: "/admin",
    });
    return null;
  } catch (err) {
    if (err instanceof CredentialsSignin && err.code === "rate_limited") {
      return fail("Too many failed attempts. Try again in 15 minutes.");
    }
    if (err instanceof AuthError) return fail("Incorrect email or password.");
    throw err; // the redirect on success is thrown too
  }
}

export async function loginWithGoogle() {
  await signIn("google", { redirectTo: "/admin" });
}

export async function logout() {
  await signOut({ redirectTo: "/admin/login" });
}

// ─── products ────────────────────────────────────────────────────────────────

export async function saveProduct(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();

  const id = text(fd, "id", 40) || null;
  const name = text(fd, "name", 120);
  const slug = slugify(text(fd, "slug", 80) || name);
  const description = text(fd, "description", 2000);
  const categoryId = text(fd, "categoryId", 40);
  const price = naira(fd, "price");
  const compareAt = naira(fd, "compareAt");

  if (!name) return fail("Please enter a product name.");
  if (!slug) return fail("Please enter a URL slug.");
  if (!description) return fail("Please add a short description.");
  if (!categoryId) return fail("Please choose a category.");
  if (Number.isNaN(compareAt)) return fail("Original price must be a whole number of Naira.");

  // Options (sizes, packs…): parallel arrays from the form
  const optionIds = fd.getAll("optionId").map(String);
  const optionLabels = fd.getAll("optionLabel").map((v) => String(v).trim().slice(0, 80));
  const optionPrices = fd.getAll("optionPrice").map((v) => String(v).replace(/[₦,\s]/g, ""));
  const options: { id: string; label: string; price: number; sortOrder: number }[] = [];
  for (let i = 0; i < optionLabels.length; i++) {
    if (!optionLabels[i] && !optionPrices[i]) continue; // blank row
    const p = Number(optionPrices[i]);
    if (!optionLabels[i] || !Number.isInteger(p) || p <= 0) {
      return fail("Each option needs a label and a price in whole Naira.");
    }
    options.push({ id: optionIds[i] ?? "", label: optionLabels[i], price: p, sortOrder: i });
  }

  if (!options.length && (price === null || Number.isNaN(price) || price <= 0)) {
    return fail("Please enter a price, or add at least one option.");
  }
  const basePrice = options.length ? Math.min(...options.map((o) => o.price)) : price!;

  // Image: a new upload wins over the URL field
  let image = text(fd, "image", 500);
  const file = fd.get("imageFile");
  if (file instanceof File && file.size > 0) {
    try {
      image = await uploadImage(file);
    } catch (err) {
      if (err instanceof UploadError) return fail(err.message);
      throw err;
    }
  }
  if (!image) return fail("Please upload a product photo.");
  if (!isAllowedImageUrl(image)) {
    return fail("That image URL isn't supported. Upload the photo instead.");
  }

  const data = {
    name,
    slug,
    description,
    image,
    price: basePrice,
    compareAt: compareAt || null,
    featured: checked(fd, "featured"),
    popular: checked(fd, "popular"),
    active: checked(fd, "active"),
    category: { connect: { id: categoryId } },
  };

  try {
    await prisma.$transaction(async (tx) => {
      const product = id
        ? await tx.product.update({ where: { id }, data })
        : await tx.product.create({ data });

      // Keep existing option ids so customers' carts stay valid after an edit.
      const keep = options.filter((o) => o.id).map((o) => o.id);
      await tx.productOption.deleteMany({ where: { productId: product.id, id: { notIn: keep } } });
      for (const o of options) {
        const row = { label: o.label, price: o.price, sortOrder: o.sortOrder };
        if (o.id) {
          await tx.productOption.updateMany({ where: { id: o.id, productId: product.id }, data: row });
        } else {
          await tx.productOption.create({ data: { ...row, productId: product.id } });
        }
      }
    });
  } catch (err) {
    if (isUniqueError(err)) return fail("Another product already uses that URL slug.");
    throw err;
  }

  updateTag(TAGS.catalog);
  redirect(`/admin/products?saved=${encodeURIComponent(name)}`);
}

export async function setProductActive(id: string, active: boolean) {
  await requireAdmin();
  await prisma.product.update({ where: { id }, data: { active } });
  updateTag(TAGS.catalog);
  refresh();
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  const used = await prisma.orderItem.count({ where: { productId: id } });
  if (used) {
    // Has past orders: hide it instead so order history stays linked.
    await prisma.product.update({ where: { id }, data: { active: false } });
  } else {
    await prisma.product.delete({ where: { id } });
  }
  updateTag(TAGS.catalog);
  redirect("/admin/products");
}

// ─── categories ──────────────────────────────────────────────────────────────

export async function saveCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(fd, "id", 40) || null;
  const name = text(fd, "name", 80);
  const slug = slugify(text(fd, "slug", 80) || name);
  const sortOrder = Number(text(fd, "sortOrder", 6) || 0) || 0;
  if (!name || !slug) return fail("Please enter a category name.");

  let image: string | null = text(fd, "image", 500) || null;
  const file = fd.get("imageFile");
  if (file instanceof File && file.size > 0) {
    try {
      image = await uploadImage(file, "categories");
    } catch (err) {
      if (err instanceof UploadError) return fail(err.message);
      throw err;
    }
  }
  if (image && !isAllowedImageUrl(image)) return fail("That image URL isn't supported. Upload the photo instead.");

  try {
    const data = { name, slug, image, sortOrder };
    if (id) await prisma.category.update({ where: { id }, data });
    else await prisma.category.create({ data });
  } catch (err) {
    if (isUniqueError(err)) return fail("Another category already uses that slug.");
    throw err;
  }
  updateTag(TAGS.catalog);
  refresh();
  return ok(id ? "Category saved." : `Added “${name}”.`);
}

export async function deleteCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(fd, "id", 40);
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count) return fail(`Move or delete its ${count} product(s) first.`);
  await prisma.category.delete({ where: { id } });
  updateTag(TAGS.catalog);
  refresh();
  return ok("Category deleted.");
}

// ─── delivery zones ──────────────────────────────────────────────────────────

export async function saveZone(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(fd, "id", 40) || null;
  const name = text(fd, "name", 80);
  const fee = naira(fd, "fee");
  const sortOrder = Number(text(fd, "sortOrder", 6) || 0) || 0;
  if (!name) return fail("Please enter the area name.");
  if (fee === null || Number.isNaN(fee)) return fail("Please enter the delivery fee in whole Naira.");

  try {
    const data = { name, fee, sortOrder, active: id ? checked(fd, "active") : true };
    if (id) await prisma.deliveryZone.update({ where: { id }, data });
    else await prisma.deliveryZone.create({ data });
  } catch (err) {
    if (isUniqueError(err)) return fail(`“${name}” is already in the list.`);
    throw err;
  }
  updateTag(TAGS.storeConfig);
  refresh();
  return ok(id ? `Saved ${name}.` : `Added ${name}.`);
}

export async function deleteZone(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  await prisma.deliveryZone.delete({ where: { id: text(fd, "id", 40) } });
  updateTag(TAGS.storeConfig);
  refresh();
  return ok("Area removed.");
}

// ─── store settings ──────────────────────────────────────────────────────────

export async function saveSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  let whatsappNumber = text(fd, "whatsappNumber", 30).replace(/\D/g, "");
  if (whatsappNumber.startsWith("0") && whatsappNumber.length === 11) {
    whatsappNumber = `234${whatsappNumber.slice(1)}`;
  }
  if (whatsappNumber && whatsappNumber.length < 10) {
    return fail("Enter the WhatsApp number with country code, e.g. 2348012345678.");
  }
  const threshold = naira(fd, "freeDeliveryThreshold");
  if (Number.isNaN(threshold)) return fail("Free delivery threshold must be a whole number of Naira.");

  const data = {
    whatsappNumber,
    pickupAddress: text(fd, "pickupAddress", 300),
    pickupHours: text(fd, "pickupHours", 120),
    pickupEnabled: checked(fd, "pickupEnabled"),
    deliveryEnabled: checked(fd, "deliveryEnabled"),
    freeDeliveryThreshold: threshold || null,
  };
  if (!data.pickupEnabled && !data.deliveryEnabled) {
    return fail("Keep at least one of pickup or delivery switched on.");
  }
  await prisma.storeSettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  updateTag(TAGS.storeConfig);
  refresh();
  return ok("Settings saved.");
}

// ─── orders ──────────────────────────────────────────────────────────────────

const ORDER_STATUSES: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "OUT_FOR_DELIVERY",
  "COMPLETED",
  "CANCELLED",
];
const PAYMENT_STATUSES: PaymentStatus[] = ["UNPAID", "PAID", "FAILED", "REFUNDED"];

export async function updateOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(fd, "id", 40);
  const status = text(fd, "status", 30) as OrderStatus;
  const paymentStatus = text(fd, "paymentStatus", 30) as PaymentStatus;
  if (!ORDER_STATUSES.includes(status) || !PAYMENT_STATUSES.includes(paymentStatus)) {
    return fail("Invalid status.");
  }
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return fail("Order not found.");

  await prisma.order.update({
    where: { id },
    data: {
      status,
      paymentStatus,
      paidAt: paymentStatus === "PAID" ? (order.paidAt ?? new Date()) : order.paidAt,
      paymentChannel:
        paymentStatus === "PAID" && !order.paymentChannel && order.paymentMethod === "WHATSAPP"
          ? "manual"
          : order.paymentChannel,
    },
  });
  refresh();
  return ok("Order updated.");
}

// ─── admin users ─────────────────────────────────────────────────────────────

export async function saveAdmin(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const id = text(fd, "id", 40) || null;
  const email = text(fd, "email", 200).toLowerCase();
  const name = text(fd, "name", 80) || null;
  const password = String(fd.get("password") ?? "");

  if (!id && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Please enter a valid email.");
  if (password && password.length < 8) return fail("Passwords must be at least 8 characters.");
  if (!id && !password && !googleEnabled) {
    return fail("Set a password. Google sign-in isn't configured yet.");
  }

  const passwordHash = password ? await bcrypt.hash(password, 12) : undefined;
  try {
    if (id) {
      const active = checked(fd, "active");
      if (id === me.id && !active) return fail("You can't deactivate your own account.");
      await prisma.adminUser.update({
        where: { id },
        data: {
          name,
          active,
          passwordHash,
          // A password chosen for someone else should be replaced by them.
          ...(passwordHash && { mustChangePassword: id !== me.id }),
        },
      });
    } else {
      await prisma.adminUser.create({
        data: { email, name, passwordHash: passwordHash ?? null, mustChangePassword: Boolean(passwordHash) },
      });
    }
  } catch (err) {
    if (isUniqueError(err)) return fail("That email is already an admin.");
    throw err;
  }
  refresh();
  return ok(id ? "Admin updated." : `${email} can now sign in.`);
}

export async function deleteAdmin(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const id = text(fd, "id", 40);
  if (id === me.id) return fail("You can't remove your own account.");
  await prisma.adminUser.delete({ where: { id } });
  refresh();
  return ok("Admin removed.");
}

export async function changeOwnPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const current = String(fd.get("currentPassword") ?? "");
  const next = String(fd.get("newPassword") ?? "");
  const confirm = String(fd.get("confirmPassword") ?? "");

  if (next.length < 8) return fail("Your new password must be at least 8 characters.");
  if (next.length > 200) return fail("That password is too long.");
  if (next !== confirm) return fail("The new passwords don't match.");

  const admin = await prisma.adminUser.findUnique({ where: { id: me.id }, select: { passwordHash: true } });
  if (admin?.passwordHash) {
    if (!current) return fail("Enter your current password.");
    if (!(await bcrypt.compare(current, admin.passwordHash))) return fail("Your current password is incorrect.");
    if (await bcrypt.compare(next, admin.passwordHash)) return fail("Choose a password different from your current one.");
  }

  await prisma.adminUser.update({
    where: { id: me.id },
    data: { passwordHash: await bcrypt.hash(next, 12), mustChangePassword: false },
  });
  refresh();
  return ok("Password changed. Use it next time you sign in.");
}
