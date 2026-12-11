import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Toaster } from "@/components/toaster";

export default function ShopLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <Toaster />
    </>
  );
}
