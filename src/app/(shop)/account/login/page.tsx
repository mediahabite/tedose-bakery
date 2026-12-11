import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { googleEnabled } from "@/auth";
import { getCurrentCustomer } from "@/lib/customer-session";
import { LOCKOUT_MINUTES } from "@/lib/login-throttle";
import { AccountShell, Panel } from "../_shell";
import { GoogleButton, LinkForm, PasswordForm } from "./forms";

export const metadata: Metadata = { title: "Sign in" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function CustomerLoginPage({ searchParams }: PageProps<"/account/login">) {
  const sp = await searchParams;
  // Where to go after signing in. Only paths on this site, never another domain.
  const nextRaw = first(sp.next) ?? "/account";
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/account";
  if (await getCurrentCustomer()) redirect(next);

  const error = first(sp.error);
  const code = first(sp.code);
  const message =
    error === "CredentialsSignin"
      ? code === "rate_limited"
        ? `Too many failed attempts. Try again in ${LOCKOUT_MINUTES} minutes, or use a sign-in link.`
        : code === "link_invalid"
          ? "That sign-in link has expired or was already used. Request a new one below."
          : "Incorrect phone/email or password."
      : error === "link_invalid"
        ? "That sign-in link has expired or was already used. Request a new one below."
        : error
          ? "Sign-in didn't work. Please try again."
          : null;

  return (
    <AccountShell title="My Account" crumb="Sign in">
      {first(sp.reset) && (
        <p role="status" className="mb-4 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Your password has been reset. Sign in with your new password.
        </p>
      )}
      {message && (
        <p role="alert" className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {message}
        </p>
      )}
      <Panel>
        <h2 className="text-xl font-bold">Sign in</h2>
        <p className="mt-1 text-sm text-neutral-500">See your orders and check out faster.</p>

        {googleEnabled && (
          <div className="mt-6">
            <GoogleButton next={next} />
          </div>
        )}

        <div className="mt-6">
          <PasswordForm next={next} />
          <p className="mt-3 text-right text-sm">
            <Link href="/account/forgot" className="text-brand-600 hover:underline">
              Forgot password?
            </Link>
          </p>
        </div>

        <div className="my-6 flex items-center gap-3 text-xs text-neutral-400">
          <span className="h-px flex-1 bg-neutral-200" /> or get a link by email <span className="h-px flex-1 bg-neutral-200" />
        </div>
        <LinkForm />
      </Panel>
      <p className="mt-6 text-center text-sm text-neutral-600">
        New here?{" "}
        <Link href={`/account/register${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-brand-600 hover:underline">
          Create an account
        </Link>
      </p>
    </AccountShell>
  );
}
