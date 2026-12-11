import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2, Search } from "lucide-react";
import { PageBanner } from "@/components/page-banner";
import { OrderReceipt } from "@/components/order-receipt";

export const metadata: Metadata = { title: "Track Order" };

export default function TrackOrderPage({ searchParams }: PageProps<"/track-order">) {
  return (
    <>
      <PageBanner title="Track Order" crumbs={[{ label: "Track Order" }]} />
      <section className="bg-canvas py-12">
        <div className="container-x max-w-3xl space-y-8">
          <div className="rounded-xl bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-lg font-bold">Find your order</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Enter the order reference from your confirmation page, WhatsApp message or Paystack receipt.
            </p>
            <form action="/track-order" className="mt-5 flex flex-col gap-3 sm:flex-row">
              <input
                name="ref"
                required
                placeholder="e.g. TDS-M4X2K9-A1B2C3"
                className="input font-mono uppercase"
                aria-label="Order reference"
              />
              <button className="btn-primary shrink-0">
                <Search className="size-4" /> Track
              </button>
            </form>
          </div>

          <Suspense
            fallback={
              <div className="flex justify-center p-8">
                <Loader2 className="size-6 animate-spin text-brand-600" />
              </div>
            }
          >
            <Lookup searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </>
  );
}

async function Lookup({ searchParams }: Pick<PageProps<"/track-order">, "searchParams">) {
  const { ref } = await searchParams;
  const reference = (Array.isArray(ref) ? ref[0] : ref)?.trim().toUpperCase();
  if (!reference) return null;
  return <OrderReceipt reference={reference} />;
}
