import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { CatalogProvider } from "@/components/catalog-provider";
import { MediaProvider } from "@/components/app-image";
import { getCatalog, getMediaConfig } from "@/lib/catalog";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Tedose — Bake 'n' Cream | Artisan Bakery & Pastries",
    template: "%s | Tedose Bakery",
  },
  description:
    "Hand-kneaded sourdoughs, crisp brioche, celebration cakes and French patisserie, baked fresh every morning and delivered to your door.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Cached ("use cache" + tag); refreshed when an admin edits the catalog.
  const [catalog, media] = await Promise.all([getCatalog(), getMediaConfig()]);
  return (
    <html lang="en" className={`${jakarta.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <MediaProvider config={media}>
          <CatalogProvider catalog={catalog}>{children}</CatalogProvider>
        </MediaProvider>
      </body>
    </html>
  );
}
