import "server-only";
import { cache } from "react";
import { customerAuth } from "@/customer-auth";
import { prisma } from "./db";

/** The signed-in customer, or null. */
export const getCurrentCustomer = cache(async () => {
  const session = await customerAuth();
  const id = session?.user?.id;
  if (!id) return null;
  return prisma.customer.findUnique({ where: { id } });
});

export type CurrentCustomer = NonNullable<Awaited<ReturnType<typeof getCurrentCustomer>>>;

/**
 * Orders a customer may see: ones placed while signed in, plus guest orders with
 * an email they've proved they own. A phone number alone is never enough, since
 * anyone could type someone else's number.
 */
export function customerOrdersWhere(c: CurrentCustomer) {
  return {
    OR: [
      { customerId: c.id },
      ...(c.email && c.emailVerified ? [{ email: c.email }] : []),
    ],
  };
}
