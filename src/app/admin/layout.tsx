import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Tedose Admin" },
  robots: { index: false, follow: false },
};

// The admin area reads the session and live database data on every request.
export const instant = false;

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-full flex-1 bg-neutral-50">{children}</div>;
}
