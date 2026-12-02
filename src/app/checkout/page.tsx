import type { Metadata } from "next";
import { PageBanner } from "@/components/page-banner";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    <>
      <PageBanner
        title="Checkout"
        crumbs={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]}
      />
      <section className="bg-canvas py-12">
        <div className="container-x">
          <CheckoutForm />
        </div>
      </section>
    </>
  );
}
