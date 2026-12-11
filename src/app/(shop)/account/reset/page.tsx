import type { Metadata } from "next";
import Link from "next/link";
import { peekCustomerToken } from "@/lib/customers";
import { AccountShell, Panel } from "../_shell";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default async function ResetPage({ searchParams }: PageProps<"/account/reset">) {
  const { token: t } = await searchParams;
  const token = (Array.isArray(t) ? t[0] : t) ?? "";
  const valid = await peekCustomerToken(token, "RESET_PASSWORD");

  return (
    <AccountShell title="My Account" crumb="New password">
      <Panel>
        {valid ? (
          <>
            <h2 className="text-xl font-bold">Choose a new password</h2>
            <p className="mt-1 text-sm text-neutral-500">For {valid.email}</p>
            <ResetForm token={token} />
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold">This link has expired</h2>
            <p className="mt-2 text-sm text-neutral-600">Reset links work once and expire after an hour.</p>
            <Link href="/account/forgot" className="btn-primary mt-6">Send a new link</Link>
          </>
        )}
      </Panel>
    </AccountShell>
  );
}
