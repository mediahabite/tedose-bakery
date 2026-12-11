import Link from "next/link";
import { CakeSlice } from "lucide-react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <section className="bg-canvas py-24">
          <div className="container-x max-w-md text-center">
            <CakeSlice className="mx-auto size-14 text-brand-300" />
            <h1 className="mt-6 text-3xl font-extrabold">Page not found</h1>
            <p className="mt-3 text-neutral-600">
              Looks like this one didn&apos;t rise. Let&apos;s get you back to the good stuff.
            </p>
            <Link href="/shop" className="btn-primary mt-8">
              Go to the shop
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
