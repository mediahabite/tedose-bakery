"use client";

import { ActionForm, SubmitButton } from "@/components/action-form";
import { requestPasswordReset } from "../actions";

export function ForgotForm() {
  return (
    <ActionForm action={requestPasswordReset} className="mt-6 space-y-4">
      <div>
        <label className="label" htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>
      <SubmitButton className="btn-primary w-full" pendingText="Sending…">Send reset link</SubmitButton>
    </ActionForm>
  );
}
