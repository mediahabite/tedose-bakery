import type { Metadata } from "next";
import Link from "next/link";
import { peekCustomerToken } from "@/lib/customers";
import { signInWithLink } from "../actions";
import { AccountShell, Panel } from "../_shell";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

// The emailed link lands here. Signing in needs a tap, because email apps and
// spam filters often open links automatically, which would use up the link.
export default async function VerifyLinkPage({ searchParams }: PageProps<"/account/verify">) {
  const { token: t } = await searchParams;
  const token = (Array.isArray(t) ? t[0] : t) ?? "";
  const valid = await peekCustomerToken(token, "LOGIN");

  return (
    <AccountShell title="My Account" crumb="Sign in">
      <Panel className="text-center">
        {valid ? (
          <>
            <h2 className="text-xl font-bold">Sign in to Tedose Bakery</h2>
            <p className="mt-2 text-sm text-neutral-600">as {valid.email}</p>
            <form action={signInWithLink} className="mt-6">
              <input type="hidden" name="token" value={token} />
              <button className="btn-primary w-full">Sign in</button>
            </form>
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold">This link has expired</h2>
            <p className="mt-2 text-sm text-neutral-600">Sign-in links work once and expire after 30 minutes.</p>
            <Link href="/account/login" className="btn-primary mt-6">Get a new link</Link>
          </>
        )}
      </Panel>
    </AccountShell>
  );
}
