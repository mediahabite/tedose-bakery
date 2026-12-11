"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { ChevronDown, Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { Logo } from "./logo";
import { NavLinks, NAV } from "./nav-links";
import { useCatalog } from "./catalog-provider";
import { useShop } from "@/store/shop-store";

export function Header() {
  const { cart, wishlist } = useShop();
  const { categories } = useCatalog();
  const cartCount = cart.reduce((n, i) => n + i.qty, 0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  return (
    <header id="top" className="sticky top-0 z-50 border-b border-neutral-100 bg-white/95 backdrop-blur">
      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-8 lg:flex" aria-label="Main">
          <Suspense fallback={<NavLinks.Static />}>
            <NavLinks />
          </Suspense>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="grid size-10 place-items-center rounded-full text-neutral-700 transition hover:bg-brand-50 hover:text-brand-600"
            aria-label="Search"
          >
            <Search className="size-[18px]" />
          </button>
          <Link
            href="/wishlist"
            className="relative grid size-10 place-items-center rounded-full text-neutral-700 transition hover:bg-brand-50 hover:text-brand-600"
            aria-label={`Wishlist (${wishlist.length})`}
          >
            <Heart className="size-[18px]" />
            <Badge n={wishlist.length} />
          </Link>
          <Link
            href="/account"
            className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm text-neutral-700 transition hover:text-brand-600 md:flex"
          >
            <User className="size-[18px]" />
            My Account
          </Link>
          <Link
            href="/cart"
            className="relative grid size-10 place-items-center rounded-full text-neutral-700 transition hover:bg-brand-50 hover:text-brand-600"
            aria-label={`Cart (${cartCount} items)`}
          >
            <ShoppingBag className="size-[18px]" />
            <Badge n={cartCount} />
          </Link>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full text-neutral-700 hover:bg-brand-50 lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-neutral-100 bg-white">
          <form onSubmit={submitSearch} className="container-x flex gap-2 py-3">
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search croissants, cakes, sourdough…"
              className="input"
              aria-label="Search products"
            />
            <button className="btn-primary">Search</button>
          </form>
        </div>
      )}

      {mobileOpen && (
        <div className="border-t border-neutral-100 bg-white lg:hidden">
          <nav className="container-x flex flex-col py-3" aria-label="Mobile">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-2 py-2.5 text-sm font-medium text-neutral-700 hover:bg-brand-50 hover:text-brand-600"
              >
                {item.label}
              </Link>
            ))}
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between rounded-md px-2 py-2.5 text-sm font-medium text-neutral-700 hover:bg-brand-50">
                Categories <ChevronDown className="size-4 transition group-open:rotate-180" />
              </summary>
              <div className="pl-4">
                {categories.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/shop?category=${c.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-md px-2 py-2 text-sm text-neutral-600 hover:text-brand-600"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </details>
            <Link
              href="/account"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-2 py-2.5 text-sm font-medium text-neutral-700 hover:bg-brand-50 md:hidden"
            >
              My Account
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

function Badge({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="absolute right-0.5 top-0.5 grid min-w-4 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold leading-4 text-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}
