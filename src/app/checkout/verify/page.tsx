import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { PageBanner } from "@/components/page-banner";
import { OrderReceipt, StatusCard } from "@/components/order-receipt";

export const metadata: Metadata = { title: "Order confirmation", robots: { index: false } };

/** Paystack redirects here after payment: /checkout/verify?reference=...&trxref=... */
export default function VerifyPage({ searchParams }: PageProps<"/checkout/verify">) {
  return (
    <>
      <PageBanner title="Order confirmation" crumbs={[{ label: "Checkout" }]} />
      <section className="bg-canvas py-12">
        <div className="container-x max-w-3xl">
          <Suspense fallback={<Verifying />}>
            <Result searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </>
  );
}

async function Result({ searchParams }: Pick<PageProps<"/checkout/verify">, "searchParams">) {
  const sp = await searchParams;
  const ref = sp.reference ?? sp.trxref;
  const reference = Array.isArray(ref) ? ref[0] : ref;
  if (!reference) {
    return (
      <StatusCard
        tone="error"
        title="Missing payment reference"
        text="We couldn't tell which payment to check."
        action={{ href: "/track-order", label: "Track an order" }}
      />
    );
  }
  return <OrderReceipt reference={reference} clearCart showCustomer />;
}

function Verifying() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-white p-12 text-neutral-600 shadow-sm">
      <Loader2 className="size-8 animate-spin text-brand-600" />
      Confirming your payment with Paystack…
    </div>
  );
}
