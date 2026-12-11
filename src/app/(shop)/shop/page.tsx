import type { Metadata } from "next";
import { Suspense } from "react";
import { PageBanner } from "@/components/page-banner";
import { ShopBrowser } from "./shop-browser";

export const metadata: Metadata = { title: "Shop" };

export default function ShopPage() {
  return (
    <>
      <PageBanner title="Shop" crumbs={[{ label: "Shop" }]} />
      <section className="bg-canvas py-12">
        <div className="container-x">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-white" />}>
            <ShopBrowser />
          </Suspense>
        </div>
      </section>
    </>
  );
}
