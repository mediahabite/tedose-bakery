"use client";

import { ActionForm, SubmitButton } from "@/components/action-form";
import { resetPassword } from "../actions";

export function ResetForm({ token }: { token: string }) {
  return (
    <ActionForm action={resetPassword} className="mt-6 space-y-4">
      <input type="hidden" name="token" value={token} />
      <div>
        <label className="label" htmlFor="password">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="confirm">Confirm new password</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required className="input" />
      </div>
      <SubmitButton className="btn-primary w-full" pendingText="Saving…">Save password</SubmitButton>
    </ActionForm>
  );
}
