import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function PageBanner({
  title,
  crumbs,
}: {
  title: string;
  crumbs: { label: string; href?: string }[];
}) {
  return (
    <section className="relative overflow-hidden bg-brand-900">
      <div
        aria-hidden
        className="absolute inset-0 opacity-30 [background:radial-gradient(circle_at_20%_20%,#a960c3_0,transparent_40%),radial-gradient(circle_at_85%_70%,#8e3ea9_0,transparent_35%)]"
      />
      <div className="container-x relative py-12 sm:py-14">
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{title}</h1>
        <nav aria-label="Breadcrumb" className="mt-3 flex flex-wrap items-center gap-1 text-sm text-brand-200">
          <Link href="/" className="hover:text-white">
            Home
          </Link>
          {crumbs.map((c) => (
            <span key={c.label} className="flex items-center gap-1">
              <ChevronRight className="size-3.5" />
              {c.href ? (
                <Link href={c.href} className="hover:text-white">
                  {c.label}
                </Link>
              ) : (
                <span className="text-white">{c.label}</span>
              )}
            </span>
          ))}
        </nav>
      </div>
    </section>
  );
}
