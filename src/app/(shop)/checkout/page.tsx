import type { Metadata } from "next";
import { PageBanner } from "@/components/page-banner";
import { getStoreConfig } from "@/lib/catalog";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const config = await getStoreConfig();
  return (
    <>
      <PageBanner
        title="Checkout"
        crumbs={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]}
      />
      <section className="bg-canvas py-12">
        <div className="container-x">
          <CheckoutForm config={config} />
        </div>
      </section>
    </>
  );
}
