import type { Metadata } from "next";
import { AppImage } from "@/components/app-image";
import { notFound } from "next/navigation";
import { Clock, Leaf, Truck } from "lucide-react";
import { PageBanner } from "@/components/page-banner";
import { ProductCard } from "@/components/product-card";
import { getCatalog, getProduct, getStoreConfig } from "@/lib/catalog";
import { discountPercent, formatNaira } from "@/lib/products";
import { PurchasePanel } from "./purchase-panel";

export async function generateStaticParams() {
  const { products } = await getCatalog();
  // Cache Components needs at least one param; new products render on first visit.
  return products.length ? products.map((p) => ({ slug: p.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  return product ? { title: product.name, description: product.description } : {};
}

export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const [{ categories, products }, config] = await Promise.all([getCatalog(), getStoreConfig()]);
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const category = categories.find((c) => c.slug === product.category);
  const discount = discountPercent(product);
  const related = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  return (
    <>
      <PageBanner
        title={product.name}
        crumbs={[
          { label: "Shop", href: "/shop" },
          ...(category ? [{ label: category.name, href: `/shop?category=${category.slug}` }] : []),
          { label: product.name },
        ]}
      />

      <section className="py-12 lg:py-16">
        <div className="container-x grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-brand-50">
            <AppImage
              src={product.image}
              alt={product.name}
              fill
              priority
              sizes="(min-width:1024px) 50vw, 100vw"
              className="object-cover"
            />
            {discount > 0 && (
              <span className="absolute left-4 top-4 rounded-md bg-brand-600 px-2.5 py-1 text-sm font-bold text-white">
                -{discount}%
              </span>
            )}
          </div>

          <div>
            {category && (
              <p className="text-xs font-bold uppercase tracking-widest text-brand-500">
                {category.name}
              </p>
            )}
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">{product.name}</h2>
            <p className="mt-4 leading-relaxed text-neutral-600">{product.description}</p>

            <PurchasePanel product={product} />

            <ul className="mt-8 grid gap-3 border-t border-neutral-100 pt-6 text-sm text-neutral-600">
              <li className="flex items-center gap-3">
                <Clock className="size-4 text-brand-500" /> Baked fresh every morning before 6am
              </li>
              <li className="flex items-center gap-3">
                <Truck className="size-4 text-brand-500" />
                {config.freeDeliveryThreshold !== null
                  ? `Delivery across Lagos, free on orders over ${formatNaira(config.freeDeliveryThreshold)}`
                  : "Delivery across Lagos or pickup from our bakery"}
              </li>
              <li className="flex items-center gap-3">
                <Leaf className="size-4 text-brand-500" /> Organic flour, free-range eggs, real
                butter
              </li>
            </ul>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="bg-canvas py-14">
          <div className="container-x">
            <h2 className="text-2xl font-extrabold tracking-tight">You may also like</h2>
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} size="sm" />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
