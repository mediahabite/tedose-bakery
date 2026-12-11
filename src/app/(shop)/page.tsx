import { AppImage } from "@/components/app-image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, CreditCard, Gift, Truck } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { getCatalog } from "@/lib/catalog";
import { IMAGES, categoryCount } from "@/lib/products";

const features = [
  {
    icon: CreditCard,
    title: "Secure Online Payment",
    text: "Fast, encrypted checkout powered by Paystack.",
  },
  {
    icon: Truck,
    title: "Same-day Delivery",
    text: "Warm from our deck oven straight to your door.",
  },
  {
    icon: BadgeCheck,
    title: "Quality Assurance",
    text: "Stone-milled organic flour & real French butter.",
  },
  {
    icon: Gift,
    title: "Best prices & offers",
    text: "Fresh daily discounts on handcrafted items.",
  },
];

export default async function Home() {
  const { categories, products } = await getCatalog();
  const featured = products.filter((p) => p.featured);
  const popular = products.filter((p) => p.popular);

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-brand-950">
        <AppImage
          src={IMAGES.hero}
          alt="Fresh pastries and breads on bakery shelves"
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950/95 via-brand-900/75 to-brand-900/20" />
        <div className="container-x py-24 sm:py-32 lg:py-40">
          <span className="inline-block rounded bg-brand-600 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-white">
            Fresh from the oven
          </span>
          <h1 className="mt-5 max-w-xl text-5xl font-extrabold uppercase leading-[1.02] tracking-tight text-white sm:text-6xl">
            Best bakes
            <br />
            in Galaxy
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-brand-100/90">
            Save up to 30% on your first order of hand-kneaded sourdoughs, crisp brioche, and
            gourmet French patisserie.
          </p>
          <Link href="/shop" className="btn-primary mt-8">
            Shop Now <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* Feature strip */}
      <section className="border-b border-neutral-100">
        <div className="container-x grid grid-cols-1 gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
                <Icon className="size-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold">{title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-neutral-500">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="bg-canvas py-16">
        <div className="container-x">
          <SectionHeading title="Cakes, Breads & Pastries" />
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="border-y border-neutral-100 py-14">
        <div className="container-x grid grid-cols-3 gap-y-10 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={`/shop?category=${c.slug}`}
              className="group flex flex-col items-center text-center"
            >
              <span className="relative size-20 overflow-hidden rounded-full ring-4 ring-brand-50 transition group-hover:ring-brand-200 sm:size-24">
                {c.image && (
                  <AppImage src={c.image} alt="" fill sizes="96px" className="object-cover" />
                )}
              </span>
              <span className="mt-4 text-sm font-semibold group-hover:text-brand-600">
                {c.name}
              </span>
              <span className="mt-0.5 text-xs text-neutral-500">
                {categoryCount(products, c.slug)} Available
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular */}
      <section className="bg-canvas py-16">
        <div className="container-x">
          <SectionHeading title="Popular Products" />
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {popular.map((p) => (
              <ProductCard key={p.id} product={p} size="sm" />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
      <Link
        href="/shop"
        className="flex shrink-0 items-center gap-1 text-sm font-medium text-brand-600 hover:underline"
      >
        See All Products <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}
