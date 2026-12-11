import type { Metadata } from "next";
import { AppImage } from "@/components/app-image";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/products";
import { Card, PageHeader } from "../../_components/ui";
import { ProductRowActions } from "../../_components/product-row-actions";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const { saved } = await searchParams;
  const products = await prisma.product.findMany({
    orderBy: [{ active: "desc" }, { category: { sortOrder: "asc" } }, { name: "asc" }],
    include: { category: { select: { name: true } }, options: { orderBy: { sortOrder: "asc" } } },
  });

  return (
    <>
      <PageHeader
        title="Products"
        description={`${products.filter((p) => p.active).length} on sale · ${products.filter((p) => !p.active).length} hidden`}
        action={{ href: "/admin/products/new", label: "Add product" }}
      />
      {saved && (
        <p role="status" className="mb-4 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Saved “{saved}”. The shop is updated.
        </p>
      )}
      <Card className="!p-0">
        <ul className="divide-y divide-neutral-100">
          {products.map((p) => {
            const prices = p.options.length ? p.options.map((o) => o.price) : [p.price];
            const min = Math.min(...prices);
            const max = Math.max(...prices);
            return (
              <li key={p.id} className={`flex items-center gap-4 px-4 py-3 sm:px-6 ${p.active ? "" : "opacity-60"}`}>
                <span className="relative size-14 shrink-0 overflow-hidden rounded-md bg-brand-50">
                  <AppImage src={p.image} alt="" fill sizes="56px" className="object-cover" />
                </span>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/products/${p.id}`} className="font-semibold hover:text-brand-600">
                    {p.name}
                  </Link>
                  <p className="text-xs text-neutral-500">
                    {p.category.name}
                    {p.options.length > 0 && ` · ${p.options.length} options`}
                    {p.featured && " · Featured"}
                    {p.popular && " · Popular"}
                    {!p.active && " · Hidden"}
                  </p>
                </div>
                <p className="hidden text-sm font-semibold sm:block">
                  {min === max ? formatNaira(min) : `${formatNaira(min)} – ${formatNaira(max)}`}
                </p>
                <ProductRowActions id={p.id} active={p.active} />
              </li>
            );
          })}
        </ul>
        {!products.length && <p className="px-6 py-12 text-center text-sm text-neutral-500">No products yet.</p>}
      </Card>
    </>
  );
}
