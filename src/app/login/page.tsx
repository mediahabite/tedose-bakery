import type { Metadata } from "next";
import Link from "next/link";
import { PageBanner } from "@/components/page-banner";

export const metadata: Metadata = { title: "Login / Register" };

// UI only: customer accounts are not wired up yet. Guests can check out and
// track orders by reference without an account.
export default function LoginPage() {
  return (
    <>
      <PageBanner title="My Account" crumbs={[{ label: "Login / Register" }]} />
      <section className="bg-canvas py-16">
        <div className="container-x max-w-md">
          <div className="rounded-xl bg-white p-8 shadow-sm">
            <h2 className="text-xl font-bold">Welcome back</h2>
            <p className="mt-2 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">
              Customer accounts are coming soon. You can already{" "}
              <Link href="/shop" className="font-semibold underline">
                order as a guest
              </Link>{" "}
              and{" "}
              <Link href="/track-order" className="font-semibold underline">
                track your order
              </Link>{" "}
              with its reference.
            </p>
            <fieldset disabled className="mt-6 space-y-4 opacity-60">
              <div>
                <label className="label" htmlFor="l-email">Email</label>
                <input id="l-email" type="email" className="input" />
              </div>
              <div>
                <label className="label" htmlFor="l-pass">Password</label>
                <input id="l-pass" type="password" className="input" />
              </div>
              <button className="btn-primary w-full">Sign in</button>
            </fieldset>
          </div>
        </div>
      </section>
    </>
  );
}
