import type { Metadata } from "next";
import { AppImage } from "@/components/app-image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageBanner } from "@/components/page-banner";
import { IMAGES } from "@/lib/products";

export const metadata: Metadata = { title: "About Us" };

const stats = [
  { value: "36h", label: "Sourdough fermentation" },
  { value: "5am", label: "First bake every day" },
  { value: "100%", label: "Organic stone-milled flour" },
  { value: "20+", label: "Signature recipes" },
];

export default function AboutPage() {
  return (
    <>
      <PageBanner title="About Us" crumbs={[{ label: "About Us" }]} />

      <section className="py-16">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <AppImage
              src={IMAGES.kneading}
              alt="Baker kneading dough by hand"
              fill
              sizes="(min-width:1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-500">Our story</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Baked by hand, before sunrise
            </h2>
            <p className="mt-5 leading-relaxed text-neutral-600">
              Tedose — Bake &apos;n&apos; Cream started with one sourdough starter and a stubborn
              belief that great bread takes time. Today our bakers still shape every loaf by
              hand, laminate croissant dough over three days, and decorate each celebration cake to
              order.
            </p>
            <p className="mt-4 leading-relaxed text-neutral-600">
              We use stone-milled organic flour, free-range eggs and real butter — nothing else.
              Whatever leaves our oven in the morning reaches your door the same day.
            </p>
            <Link href="/shop" className="btn-primary mt-8">
              Taste the difference <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-brand-900 py-14 text-white">
        <div className="container-x grid grid-cols-2 gap-8 text-center lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label}>
              <p className="text-4xl font-extrabold">{s.value}</p>
              <p className="mt-2 text-sm text-brand-200">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="py-16">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <div className="lg:order-2 relative aspect-[4/3] overflow-hidden rounded-2xl">
            <AppImage
              src={IMAGES.bakeryDisplay}
              alt="Our bakery counter"
              fill
              sizes="(min-width:1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-500">Visit us</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">Come say hello</h2>
            <p className="mt-5 leading-relaxed text-neutral-600">
              Our counter opens at 7am with the first trays still warm. Pop in for a coffee and a
              croissant, or order ahead online and we&apos;ll have it boxed and ready.
            </p>
            <Link href="/contact" className="btn-outline mt-8 !px-5 !py-3">
              Get in touch
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
