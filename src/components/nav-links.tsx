"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { useCatalog } from "./catalog-provider";

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact Us" },
  { href: "/track-order", label: "Track Order" },
];

function Links({ pathname }: { pathname: string | null }) {
  const { categories } = useCatalog();
  const isActive = (href: string) =>
    pathname !== null && (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const cls = (href: string) =>
    `text-sm transition hover:text-brand-600 ${
      isActive(href) ? "font-semibold text-brand-600" : "text-neutral-700"
    }`;

  return (
    <>
      {NAV.map((item) =>
        item.href === "/shop" ? (
          <div key={item.href} className="group relative">
            <Link href="/shop" className={`${cls("/shop")} flex items-center gap-1 py-6`}>
              Shop <ChevronDown className="size-3.5 transition group-hover:rotate-180" />
            </Link>
            <div className="invisible absolute left-1/2 top-full w-56 -translate-x-1/2 rounded-lg border border-neutral-100 bg-white p-2 opacity-0 shadow-xl transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              <Link
                href="/shop"
                className="block rounded-md px-3 py-2 text-sm font-semibold text-brand-600 hover:bg-brand-50"
              >
                All products
              </Link>
              {categories.map((c) => (
                <Link
                  key={c.slug}
                  href={`/shop?category=${c.slug}`}
                  className="block rounded-md px-3 py-2 text-sm text-neutral-700 hover:bg-brand-50 hover:text-brand-600"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <Link key={item.href} href={item.href} className={cls(item.href)}>
            {item.label}
          </Link>
        ),
      )}
    </>
  );
}

export function NavLinks() {
  return <Links pathname={usePathname()} />;
}

NavLinks.Static = function StaticNavLinks() {
  return <Links pathname={null} />;
};
