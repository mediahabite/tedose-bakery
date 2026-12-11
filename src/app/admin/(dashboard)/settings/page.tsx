import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { saveSettings } from "../../actions";
import { ActionForm, SubmitButton } from "../../_components/action-form";
import { Card, PageHeader } from "../../_components/ui";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdmin();
  const s = await prisma.storeSettings.findUnique({ where: { id: 1 } });

  return (
    <>
      <PageHeader title="Settings" description="Ordering, pickup and delivery options for the shop." />
      <ActionForm action={saveSettings} className="max-w-2xl space-y-6">
        <Card>
          <h2 className="font-bold">WhatsApp orders</h2>
          <div className="mt-4">
            <label className="label" htmlFor="whatsappNumber">WhatsApp number</label>
            <input
              id="whatsappNumber"
              name="whatsappNumber"
              defaultValue={s?.whatsappNumber}
              inputMode="tel"
              placeholder="2348012345678"
              className="input"
            />
            <p className="mt-1 text-xs text-neutral-500">
              Orders placed with “Order on WhatsApp” are sent to this number. Leave empty to turn WhatsApp ordering off.
            </p>
          </div>
        </Card>

        <Card>
          <h2 className="font-bold">Pickup</h2>
          <label className="mt-4 flex items-center gap-3 text-sm">
            <input type="checkbox" name="pickupEnabled" defaultChecked={s?.pickupEnabled ?? true} className="size-4 accent-brand-600" />
            Customers can pick up orders
          </label>
          <div className="mt-4 grid gap-4">
            <div>
              <label className="label" htmlFor="pickupAddress">Pickup address</label>
              <textarea id="pickupAddress" name="pickupAddress" rows={2} defaultValue={s?.pickupAddress} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="pickupHours">Pickup hours</label>
              <input id="pickupHours" name="pickupHours" defaultValue={s?.pickupHours} placeholder="Mon–Sat, 8am – 7pm" className="input" />
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="font-bold">Delivery</h2>
          <label className="mt-4 flex items-center gap-3 text-sm">
            <input type="checkbox" name="deliveryEnabled" defaultChecked={s?.deliveryEnabled ?? true} className="size-4 accent-brand-600" />
            Deliver orders (fees are set per area under Delivery areas)
          </label>
          <div className="mt-4">
            <label className="label" htmlFor="freeDeliveryThreshold">Free delivery from (₦)</label>
            <input
              id="freeDeliveryThreshold"
              name="freeDeliveryThreshold"
              inputMode="numeric"
              defaultValue={s?.freeDeliveryThreshold ?? ""}
              placeholder="Leave empty to always charge delivery"
              className="input"
            />
          </div>
        </Card>

        <SubmitButton pendingText="Saving…">Save settings</SubmitButton>
      </ActionForm>
    </>
  );
}
