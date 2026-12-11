import { PageBanner } from "@/components/page-banner";

export function AccountShell({
  title,
  crumb,
  children,
  wide = false,
}: {
  title: string;
  crumb: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <>
      <PageBanner title={title} crumbs={[{ label: crumb }]} />
      <section className="bg-canvas py-12 sm:py-16">
        <div className={`container-x ${wide ? "max-w-5xl" : "max-w-md"}`}>{children}</div>
      </section>
    </>
  );
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl bg-white p-6 shadow-sm sm:p-8 ${className}`}>{children}</div>;
}
