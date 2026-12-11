"use client";

import { ActionForm, SubmitButton } from "@/components/action-form";
import { formatNaira, type DeliveryZone } from "@/lib/products";
import { changeCustomerPassword, updateProfile } from "./actions";

export function ProfileForm({
  customer,
  zones,
}: {
  customer: { name: string; phone: string; email: string; emailVerified: boolean; address: string; zoneId: string };
  zones: DeliveryZone[];
}) {
  return (
    <ActionForm action={updateProfile} className="mt-4 space-y-4">
      <div>
        <label className="label" htmlFor="p-name">Name</label>
        <input id="p-name" name="name" defaultValue={customer.name} required autoComplete="name" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="p-phone">Phone</label>
        <input id="p-phone" name="phone" type="tel" defaultValue={customer.phone} autoComplete="tel" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="p-email">
          Email {customer.email && customer.emailVerified && <span className="font-normal text-emerald-600">· verified</span>}
        </label>
        <input id="p-email" name="email" type="email" defaultValue={customer.email} autoComplete="email" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="p-zone">Delivery area</label>
        <select id="p-zone" name="zoneId" defaultValue={customer.zoneId} className="input">
          <option value="">Not set</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>{z.name} — {formatNaira(z.fee)}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="p-address">Delivery address</label>
        <textarea id="p-address" name="address" rows={2} defaultValue={customer.address} autoComplete="street-address" className="input" />
      </div>
      <SubmitButton className="btn-outline w-full" pendingText="Saving…">Save details</SubmitButton>
    </ActionForm>
  );
}

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  return (
    <ActionForm action={changeCustomerPassword} resetOnSuccess className="mt-4 space-y-4">
      {hasPassword && (
        <div>
          <label className="label" htmlFor="c-current">Current password</label>
          <input id="c-current" name="currentPassword" type="password" autoComplete="current-password" required className="input" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="c-new">New password</label>
        <input id="c-new" name="newPassword" type="password" autoComplete="new-password" minLength={8} required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="c-confirm">Confirm new password</label>
        <input id="c-confirm" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required className="input" />
      </div>
      <SubmitButton className="btn-outline w-full" pendingText="Saving…">Save password</SubmitButton>
    </ActionForm>
  );
}
