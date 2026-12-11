import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { uploadsEnabled } from "@/lib/storage";
import { deleteCategory, saveCategory } from "../../actions";
import { ActionForm, SubmitButton } from "../../_components/action-form";
import { Card, PageHeader } from "../../_components/ui";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireAdmin();
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  const uploads = uploadsEnabled();

  return (
    <>
      <PageHeader title="Categories" description="Group products in the shop menu and filters." />

      <Card className="mb-6">
        <h2 className="font-bold">Add a category</h2>
        <ActionForm action={saveCategory} resetOnSuccess className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-48 flex-1">
            <label className="label" htmlFor="new-name">Name</label>
            <input id="new-name" name="name" required placeholder="e.g. Small Chops" className="input" />
          </div>
          {uploads && (
            <div className="min-w-48 flex-1">
              <label className="label" htmlFor="new-image">Photo <span className="font-normal text-neutral-400">optional</span></label>
              <input id="new-image" name="imageFile" type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="input !py-2" />
            </div>
          )}
          <div className="w-24">
            <label className="label" htmlFor="new-sort">Order</label>
            <input id="new-sort" name="sortOrder" inputMode="numeric" defaultValue={categories.length} className="input" />
          </div>
          <SubmitButton pendingText="Adding…">Add</SubmitButton>
        </ActionForm>
      </Card>

      <Card className="!p-0">
        <ul className="divide-y divide-neutral-100">
          {categories.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-4 md:px-6">
              <span className="size-12 shrink-0 overflow-hidden rounded-full bg-brand-50">
                {c.image && (
                  // eslint-disable-next-line @next/next/no-img-element -- small thumbnail
                  <img src={c.image} alt="" className="size-full object-cover" />
                )}
              </span>
              <ActionForm action={saveCategory} className="flex flex-1 flex-wrap items-center gap-3">
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="image" value={c.image ?? ""} />
                <input name="name" defaultValue={c.name} required aria-label="Name" className="input min-w-40 flex-1" />
                <input name="slug" defaultValue={c.slug} aria-label="Slug" className="input !w-48 font-mono" />
                <input name="sortOrder" defaultValue={c.sortOrder} inputMode="numeric" aria-label="Sort order" className="input !w-20" />
                {uploads && (
                  <input name="imageFile" type="file" accept="image/jpeg,image/png,image/webp,image/avif" aria-label="Replace photo" className="input !w-56 !py-2 text-xs" />
                )}
                <span className="w-20 text-xs text-neutral-500">{c._count.products} products</span>
                <SubmitButton className="btn-outline" pendingText="…">Save</SubmitButton>
              </ActionForm>
              <ActionForm action={deleteCategory} confirm={`Delete the ${c.name} category?`}>
                <input type="hidden" name="id" value={c.id} />
                <SubmitButton
                  className="grid size-10 place-items-center rounded-md text-neutral-400 hover:bg-red-50 hover:text-red-600"
                  aria-label={`Delete ${c.name}`}
                >
                  <Trash2 className="size-4" />
                </SubmitButton>
              </ActionForm>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
