"use client";

import { ActionForm, SubmitButton } from "@/components/action-form";
import { register } from "../actions";

export function RegisterForm({ next }: { next: string }) {
  return (
    <ActionForm action={register} className="mt-6 space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="name">Full name</label>
        <input id="name" name="name" autoComplete="name" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="phone">Phone number</label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" required placeholder="0803 123 4567" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="email">
          Email <span className="font-normal text-neutral-400">(optional, lets you reset your password)</span>
        </label>
        <input id="email" name="email" type="email" autoComplete="email" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">Choose a password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="input" />
        <p className="mt-1 text-xs text-neutral-500">At least 8 characters.</p>
      </div>
      <SubmitButton className="btn-primary w-full" pendingText="Creating account…">Create account</SubmitButton>
    </ActionForm>
  );
}
