import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { uploadsEnabled } from "@/lib/storage";
import { ProductForm } from "../../../_components/product-form";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [product, categories, orderCount] = await Promise.all([
    prisma.product.findUnique({ where: { id }, include: { options: { orderBy: { sortOrder: "asc" } } } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    prisma.orderItem.count({ where: { productId: id } }),
  ]);
  if (!product) notFound();

  return (
    <>
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-brand-600">
        <ArrowLeft className="size-4" /> Products
      </Link>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight">{product.name}</h1>
        {product.active && (
          <Link href={`/product/${product.slug}`} target="_blank" className="flex items-center gap-1 text-sm text-brand-600 hover:underline">
            View in shop <ExternalLink className="size-4" />
          </Link>
        )}
      </div>
      <ProductForm
        product={product}
        categories={categories}
        uploadsEnabled={uploadsEnabled()}
        hasOrders={orderCount > 0}
      />
    </>
  );
}
