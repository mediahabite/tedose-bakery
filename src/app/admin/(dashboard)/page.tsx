import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, ArrowRight } from "lucide-react";
import { googleEnabled } from "@/auth";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/products";
import { emailEnabled } from "@/lib/email";
import { uploadsEnabled } from "@/lib/storage";
import { Card, PageHeader, StatusBadge, formatDate } from "../_components/ui";

export const metadata: Metadata = { title: "Overview" };

const OPEN = ["PENDING", "CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY"] as const;

/** Midnight in Lagos (UTC+1, no daylight saving) for today and the 1st of this month. */
function lagosBoundaries() {
  const lagosNow = new Date(Date.now() + 60 * 60 * 1000);
  const y = lagosNow.getUTCFullYear();
  const m = lagosNow.getUTCMonth();
  const d = lagosNow.getUTCDate();
  const hour = 60 * 60 * 1000;
  return {
    today: new Date(Date.UTC(y, m, d) - hour),
    month: new Date(Date.UTC(y, m, 1) - hour),
  };
}

export default async function AdminOverview() {
  await requireAdmin();
  const { today, month } = lagosBoundaries();

  const [ordersToday, openOrders, monthRevenue, activeProducts, recent, settings] = await Promise.all([
    prisma.order.count({ where: { createdAt: { gte: today }, status: { not: "CANCELLED" } } }),
    prisma.order.count({ where: { status: { in: [...OPEN] } } }),
    prisma.order.aggregate({
      where: { paymentStatus: "PAID", paidAt: { gte: month } },
      _sum: { total: true },
    }),
    prisma.product.count({ where: { active: true } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.storeSettings.findUnique({ where: { id: 1 } }),
  ]);

  const setup = [
    !settings?.whatsappNumber && { href: "/admin/settings", text: "Add your WhatsApp number so customers can order on WhatsApp." },
    !process.env.PAYSTACK_SECRET_KEY && { href: null, text: "Set PAYSTACK_SECRET_KEY to accept online payments." },
    !uploadsEnabled() && { href: null, text: "Set IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT to upload product photos." },
    !emailEnabled() && { href: null, text: "Set RESEND_API_KEY and EMAIL_FROM to get an email for every new order." },
    !googleEnabled && { href: null, text: "Set AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET to enable Google sign-in." },
  ].filter(Boolean) as { href: string | null; text: string }[];

  return (
    <>
      <PageHeader title="Overview" description="How the bakery is doing today." />

      {setup.length > 0 && (
        <Card className="mb-6 border-l-4 border-amber-400">
          <h2 className="flex items-center gap-2 font-bold">
            <AlertCircle className="size-4 text-amber-500" /> Finish setting up
          </h2>
          <ul className="mt-3 space-y-1.5 text-sm text-neutral-600">
            {setup.map((s) => (
              <li key={s.text}>
                {s.href ? (
                  <Link href={s.href} className="text-brand-600 hover:underline">
                    {s.text}
                  </Link>
                ) : (
                  s.text
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Orders today" value={String(ordersToday)} />
        <Stat label="Open orders" value={String(openOrders)} href="/admin/orders?status=open" />
        <Stat label="Paid this month" value={formatNaira(monthRevenue._sum.total ?? 0)} />
        <Stat label="Products on sale" value={String(activeProducts)} href="/admin/products" />
      </div>

      <Card className="mt-6 !p-0">
        <div className="flex items-center justify-between px-5 py-4 sm:px-6">
          <h2 className="font-bold">Recent orders</h2>
          <Link href="/admin/orders" className="flex items-center gap-1 text-sm text-brand-600 hover:underline">
            All orders <ArrowRight className="size-4" />
          </Link>
        </div>
        {recent.length ? (
          <ul className="divide-y divide-neutral-100 border-t border-neutral-100">
            {recent.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm hover:bg-neutral-50 sm:px-6">
                  <span className="font-mono font-semibold">{o.reference}</span>
                  <span className="flex-1 text-neutral-600">{o.customerName}</span>
                  <StatusBadge status={o.paymentStatus} kind="payment" />
                  <StatusBadge status={o.status} />
                  <span className="w-24 text-right font-semibold">{formatNaira(o.total)}</span>
                  <span className="w-full text-xs text-neutral-400 sm:w-40 sm:text-right">{formatDate(o.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border-t border-neutral-100 px-6 py-10 text-center text-sm text-neutral-500">No orders yet.</p>
        )}
      </Card>
    </>
  );
}

function Stat({ label, value, href }: { label: string; value: string; href?: string }) {
  const body = (
    <>
      <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</p>
      <p className="mt-2 text-2xl font-extrabold tracking-tight">{value}</p>
    </>
  );
  return href ? (
    <Link href={href} className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-neutral-100 transition hover:ring-brand-300">
      {body}
    </Link>
  ) : (
    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-neutral-100">{body}</div>
  );
}
