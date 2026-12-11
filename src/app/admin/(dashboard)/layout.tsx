import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { Logo } from "@/components/logo";
import { requireAdmin } from "@/lib/admin-auth";
import { logout } from "../actions";
import { AdminNav } from "../_components/admin-nav";

export default async function DashboardLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  return (
    <div className="lg:grid lg:min-h-screen lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="border-b border-neutral-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-3 px-4 py-4 lg:px-5 lg:py-6">
            <Logo />
            <form action={logout} className="lg:hidden">
              <button className="grid size-9 place-items-center rounded-md text-neutral-500 hover:bg-neutral-100" aria-label="Sign out">
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
          <AdminNav />
          <div className="mt-auto hidden border-t border-neutral-100 p-4 text-sm lg:block">
            <Link href="/" target="_blank" className="flex items-center gap-2 rounded-md px-2 py-2 text-neutral-600 hover:bg-neutral-50">
              <ExternalLink className="size-4" /> View shop
            </Link>
            <p className="mt-3 truncate px-2 text-xs text-neutral-500" title={admin.email}>
              {admin.name ?? admin.email}
            </p>
            <form action={logout}>
              <button className="mt-1 flex w-full items-center gap-2 rounded-md px-2 py-2 text-neutral-600 hover:bg-neutral-50">
                <LogOut className="size-4" /> Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        {admin.mustChangePassword && (
          <p className="mb-6 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
            You&apos;re signed in with a password another admin set.{" "}
            <Link href="/admin/account" className="font-semibold underline">
              Choose your own password
            </Link>
          </p>
        )}
        {children}
      </main>
    </div>
  );
}
