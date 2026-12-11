import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { OrderReceipt } from "@/components/order-receipt";
import { customerOrdersWhere, getCurrentCustomer } from "@/lib/customer-session";
import { prisma } from "@/lib/db";
import { AccountShell } from "../../_shell";

export const metadata: Metadata = { title: "Order", robots: { index: false } };

export default async function CustomerOrderPage({ params }: PageProps<"/account/orders/[reference]">) {
  const me = await getCurrentCustomer();
  if (!me) redirect("/account/login");
  const { reference } = await params;

  // Only the customer's own orders.
  const mine = await prisma.order.findFirst({
    where: { AND: [{ reference }, customerOrdersWhere(me)] },
    select: { id: true },
  });
  if (!mine) notFound();

  return (
    <AccountShell title="My Account" crumb="Order" wide>
      <div className="mx-auto max-w-3xl">
        <Link href="/account" className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-brand-600">
          <ArrowLeft className="size-4" /> All orders
        </Link>
        <Suspense>
          <OrderReceipt reference={reference} showCustomer />
        </Suspense>
      </div>
    </AccountShell>
  );
}
