import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-auth";
import { changeOwnPassword } from "../../actions";
import { ActionForm, SubmitButton } from "../../_components/action-form";
import { Card, PageHeader } from "../../_components/ui";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const me = await requireAdmin();

  return (
    <>
      <PageHeader title="My account" description={me.email} />
      <Card className="max-w-lg">
        <h2 className="font-bold">{me.hasPassword ? "Change your password" : "Set a password"}</h2>
        {me.mustChangePassword && (
          <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Your current password was set by another admin. Choose your own so only you know it.
          </p>
        )}
        {!me.hasPassword && (
          <p className="mt-2 text-sm text-neutral-500">
            You sign in with Google. Set a password if you also want to sign in with your email.
          </p>
        )}
        <ActionForm action={changeOwnPassword} resetOnSuccess className="mt-5 space-y-4">
          {me.hasPassword && (
            <div>
              <label className="label" htmlFor="currentPassword">Current password</label>
              <input
                id="currentPassword"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                className="input"
              />
            </div>
          )}
          <div>
            <label className="label" htmlFor="newPassword">New password</label>
            <input
              id="newPassword"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              className="input"
            />
            <p className="mt-1 text-xs text-neutral-500">At least 8 characters. A short phrase is easy to remember and hard to guess.</p>
          </div>
          <div>
            <label className="label" htmlFor="confirmPassword">Confirm new password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              className="input"
            />
          </div>
          <SubmitButton pendingText="Saving…">{me.hasPassword ? "Change password" : "Set password"}</SubmitButton>
        </ActionForm>
      </Card>
    </>
  );
}
