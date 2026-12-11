import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { googleEnabled } from "@/auth";
import { getCurrentCustomer } from "@/lib/customer-session";
import { AccountShell, Panel } from "../_shell";
import { GoogleButton } from "../login/forms";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage({ searchParams }: PageProps<"/account/register">) {
  if (await getCurrentCustomer()) redirect("/account");
  const { next: n } = await searchParams;
  const raw = Array.isArray(n) ? n[0] : n;
  const next = raw?.startsWith("/") && !raw.startsWith("//") ? raw : "/account";

  return (
    <AccountShell title="My Account" crumb="Create an account">
      <Panel>
        <h2 className="text-xl font-bold">Create an account</h2>
        <p className="mt-1 text-sm text-neutral-500">Keep track of your orders and save your delivery address.</p>
        {googleEnabled && (
          <div className="mt-6">
            <GoogleButton next={next} />
            <div className="mt-6 flex items-center gap-3 text-xs text-neutral-400">
              <span className="h-px flex-1 bg-neutral-200" /> or with your phone number <span className="h-px flex-1 bg-neutral-200" />
            </div>
          </div>
        )}
        <RegisterForm next={next} />
      </Panel>
      <p className="mt-6 text-center text-sm text-neutral-600">
        Already have an account?{" "}
        <Link href="/account/login" className="font-semibold text-brand-600 hover:underline">Sign in</Link>
      </p>
    </AccountShell>
  );
}
