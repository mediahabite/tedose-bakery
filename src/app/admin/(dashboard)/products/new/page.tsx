import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { uploadsEnabled } from "@/lib/storage";
import { PageHeader } from "../../../_components/ui";
import { ProductForm } from "../../../_components/product-form";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireAdmin();
  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <PageHeader title="Add product" />
      <ProductForm categories={categories} uploadsEnabled={uploadsEnabled()} />
    </>
  );
}
