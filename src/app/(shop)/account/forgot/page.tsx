import type { Metadata } from "next";
import Link from "next/link";
import { AccountShell, Panel } from "../_shell";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPage() {
  return (
    <AccountShell title="My Account" crumb="Reset password">
      <Panel>
        <h2 className="text-xl font-bold">Forgot your password?</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Enter the email on your account and we&apos;ll send you a link to choose a new one. No email on your
          account? Contact us on WhatsApp and we&apos;ll help.
        </p>
        <ForgotForm />
      </Panel>
      <p className="mt-6 text-center text-sm">
        <Link href="/account/login" className="text-brand-600 hover:underline">Back to sign in</Link>
      </p>
    </AccountShell>
  );
}
