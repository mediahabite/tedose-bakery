import type { Metadata } from "next";
import { PageBanner } from "@/components/page-banner";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <>
      <PageBanner title="Shopping Cart" crumbs={[{ label: "Cart" }]} />
      <section className="bg-canvas py-12">
        <div className="container-x">
          <CartView />
        </div>
      </section>
    </>
  );
}
