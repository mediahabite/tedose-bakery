import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/products";
import { deleteZone, saveZone } from "../../actions";
import { ActionForm, SubmitButton } from "../../_components/action-form";
import { Card, PageHeader } from "../../_components/ui";

export const metadata: Metadata = { title: "Delivery areas" };

export default async function DeliveryZonesPage() {
  await requireAdmin();
  const [zones, settings] = await Promise.all([
    prisma.deliveryZone.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    prisma.storeSettings.findUnique({ where: { id: 1 } }),
  ]);

  return (
    <>
      <PageHeader
        title="Delivery areas"
        description="Areas within Lagos that customers can pick at checkout, each with its own delivery fee."
      />

      <Card className="mb-6">
        <h2 className="font-bold">Add an area</h2>
        <ActionForm action={saveZone} resetOnSuccess className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-48 flex-1">
            <label className="label" htmlFor="new-name">Area name</label>
            <input id="new-name" name="name" required placeholder="e.g. Lekki Phase 2" className="input" />
          </div>
          <div className="w-36">
            <label className="label" htmlFor="new-fee">Fee (₦)</label>
            <input id="new-fee" name="fee" required inputMode="numeric" placeholder="3500" className="input" />
          </div>
          <div className="w-24">
            <label className="label" htmlFor="new-sort">Order</label>
            <input id="new-sort" name="sortOrder" inputMode="numeric" defaultValue={zones.length} className="input" />
          </div>
          <SubmitButton pendingText="Adding…">Add area</SubmitButton>
        </ActionForm>
        {settings?.freeDeliveryThreshold != null && (
          <p className="mt-4 text-xs text-neutral-500">
            Delivery is free for orders of {formatNaira(settings.freeDeliveryThreshold)} or more, in every area. Change this in Settings.
          </p>
        )}
      </Card>

      <Card className="!p-0">
        <div className="hidden grid-cols-[minmax(0,1fr)_9rem_6rem_6rem_auto] gap-3 border-b border-neutral-100 px-6 py-3 text-xs font-medium uppercase tracking-wide text-neutral-500 md:grid">
          <span>Area</span>
          <span>Fee (₦)</span>
          <span>Order</span>
          <span>Active</span>
          <span className="w-36" />
        </div>
        <ul className="divide-y divide-neutral-100">
          {zones.map((z) => (
            <li key={z.id} className="flex flex-wrap items-center gap-3 px-4 py-3 md:px-6">
              <ActionForm action={saveZone} className="grid flex-1 grid-cols-2 items-center gap-3 md:grid-cols-[minmax(0,1fr)_9rem_6rem_6rem_auto]">
                <input type="hidden" name="id" value={z.id} />
                <input name="name" defaultValue={z.name} required aria-label="Area name" className="input col-span-2 md:col-span-1" />
                <input name="fee" defaultValue={z.fee} required inputMode="numeric" aria-label="Fee in Naira" className="input" />
                <input name="sortOrder" defaultValue={z.sortOrder} inputMode="numeric" aria-label="Sort order" className="input" />
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="active" defaultChecked={z.active} className="size-4 accent-brand-600" />
                  <span className="md:sr-only">Active</span>
                </label>
                <SubmitButton className="btn-outline" pendingText="…">Save</SubmitButton>
              </ActionForm>
              <ActionForm action={deleteZone} confirm={`Remove ${z.name}? Past orders keep the area name.`}>
                <input type="hidden" name="id" value={z.id} />
                <SubmitButton
                  className="grid size-10 place-items-center rounded-md text-neutral-400 hover:bg-red-50 hover:text-red-600"
                  aria-label={`Remove ${z.name}`}
                >
                  <Trash2 className="size-4" />
                </SubmitButton>
              </ActionForm>
            </li>
          ))}
        </ul>
        {!zones.length && <p className="px-6 py-12 text-center text-sm text-neutral-500">No delivery areas yet. Customers can only choose pickup.</p>}
      </Card>
    </>
  );
}
