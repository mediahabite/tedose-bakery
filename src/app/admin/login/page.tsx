import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { googleEnabled } from "@/auth";
import { LOCKOUT_MINUTES } from "@/lib/login-throttle";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  AccessDenied: "That account doesn't have admin access. Ask an existing admin to add your email.",
  OAuthAccountNotLinked: "Please sign in the same way you did before.",
  Configuration: "Sign-in isn't configured correctly. Check the server logs.",
};

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const sp = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const error = first(sp.error);
  const message = !error
    ? null
    : error === "CredentialsSignin"
      ? first(sp.code) === "rate_limited"
        ? `Too many failed attempts. Try again in ${LOCKOUT_MINUTES} minutes.`
        : "Incorrect email or password."
      : (ERRORS[error] ?? "Sign-in failed. Please try again.");

  return (
    <div className="grid min-h-screen place-items-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-xl bg-white p-8 shadow-sm ring-1 ring-neutral-100">
          <h1 className="text-xl font-bold">Admin sign in</h1>
          <p className="mt-1 text-sm text-neutral-500">Manage products, orders and delivery.</p>
          {message && (
            <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {message}
            </p>
          )}
          <LoginForm googleEnabled={googleEnabled} />
        </div>
      </div>
    </div>
  );
}
