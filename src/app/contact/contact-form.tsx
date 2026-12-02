"use client";

import { Send } from "lucide-react";

const BAKERY_EMAIL = "hello@tedose.example";

/** Opens the visitor's email app with the message pre-filled (no backend needed). */
export function ContactForm() {
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const subject = `${f.get("subject") || "Enquiry"} — from ${f.get("name")}`;
    const body = `${f.get("message")}\n\n— ${f.get("name")} (${f.get("phone") || "no phone"})`;
    window.location.href = `mailto:${BAKERY_EMAIL}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`;
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-bold">Send us a message</h2>
      <p className="mt-1 text-sm text-neutral-600">
        Custom cake orders, events, wholesale — we&apos;d love to hear from you.
      </p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="c-name">Name</label>
          <input id="c-name" name="name" required className="input" autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="c-phone">Phone</label>
          <input id="c-phone" name="phone" type="tel" className="input" autoComplete="tel" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="c-subject">Subject</label>
          <select id="c-subject" name="subject" className="input">
            <option>General enquiry</option>
            <option>Custom cake order</option>
            <option>Events & catering</option>
            <option>Wholesale</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="c-message">Message</label>
          <textarea id="c-message" name="message" required rows={5} className="input" />
        </div>
      </div>
      <button className="btn-primary mt-6">
        <Send className="size-4" /> Send message
      </button>
    </form>
  );
}
