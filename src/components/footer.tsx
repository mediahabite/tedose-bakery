import Link from "next/link";
import { ArrowUp, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "./logo";
import { getCatalog } from "@/lib/catalog";

const company = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/cart", label: "Cart" },
  { href: "/track-order", label: "Track Order" },
  { href: "/wishlist", label: "Wishlist" },
];

const customer = [
  { href: "/account", label: "My Account" },
  { href: "/account", label: "My Orders" },
  { href: "/contact", label: "Contact Us" },
  { href: "/checkout", label: "Checkout" },
];

export async function Footer() {
  const { categories } = await getCatalog();
  return (
    <footer className="bg-brand-950 text-brand-100">
      <div className="container-x grid gap-10 py-16 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo light />
          <p className="mt-5 text-sm leading-relaxed text-brand-200/80">
            Crafting pure morning joy through slow-fermented organic sourdoughs, flaky golden
            French pastries, and celebratory drip cakes baked fresh before sunrise every single
            day.
          </p>
          <div className="mt-6 flex gap-3">
            <a
              href="tel:+2348000000000"
              aria-label="Call us"
              className="grid size-9 place-items-center rounded-full bg-white/10 transition hover:bg-brand-600"
            >
              <Phone className="size-4" />
            </a>
            <a
              href="mailto:hello@tedose.example"
              aria-label="Email us"
              className="grid size-9 place-items-center rounded-full bg-white/10 transition hover:bg-brand-600"
            >
              <Mail className="size-4" />
            </a>
            <Link
              href="/contact"
              aria-label="Find us"
              className="grid size-9 place-items-center rounded-full bg-white/10 transition hover:bg-brand-600"
            >
              <MapPin className="size-4" />
            </Link>
          </div>
        </div>

        <FooterCol title="Company" links={company} />
        <FooterCol title="Customer" links={customer} />
        <FooterCol
          title="Categories"
          links={categories.map((c) => ({ href: `/shop?category=${c.slug}`, label: c.name }))}
        />
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex items-center justify-between py-5 text-xs text-brand-200/70">
          <p>© 2026 Tedose Bakery. All rights reserved.</p>
          <a
            href="#top"
            aria-label="Back to top"
            className="grid size-9 place-items-center rounded-md bg-brand-600 text-white transition hover:bg-brand-500"
          >
            <ArrowUp className="size-4" />
          </a>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h3 className="text-sm font-bold text-white">{title}</h3>
      <ul className="mt-5 space-y-3">
        {links.map((l) => (
          <li key={l.label}>
            <Link href={l.href} className="text-sm text-brand-200/80 transition hover:text-white">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
