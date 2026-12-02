import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { PageBanner } from "@/components/page-banner";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Contact Us" };

// Replace these with the bakery's real details.
const details = [
  { icon: MapPin, title: "Visit", text: "12 Baker's Lane, Lekki Phase 1, Lagos" },
  { icon: Phone, title: "Call", text: "+234 800 000 0000" },
  { icon: Mail, title: "Email", text: "hello@tedose.example" },
  { icon: Clock, title: "Hours", text: "Mon–Sat 7am–7pm · Sun 9am–3pm" },
];

export default function ContactPage() {
  return (
    <>
      <PageBanner title="Contact Us" crumbs={[{ label: "Contact Us" }]} />
      <section className="bg-canvas py-16">
        <div className="container-x grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4">
            {details.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-start gap-4 rounded-xl bg-white p-5 shadow-sm">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
                  <Icon className="size-5" />
                </span>
                <div>
                  <h3 className="font-bold">{title}</h3>
                  <p className="mt-0.5 text-sm text-neutral-600">{text}</p>
                </div>
              </div>
            ))}
          </div>
          <ContactForm />
        </div>
      </section>
    </>
  );
}
