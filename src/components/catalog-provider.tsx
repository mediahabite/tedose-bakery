"use client";

import { createContext, use, useMemo } from "react";
import type { Catalog, Product } from "@/lib/products";

const CatalogContext = createContext<Catalog>({ categories: [], products: [] });

/** Makes the database catalog (loaded once, cached, in the root layout) available to Client Components. */
export function CatalogProvider({
  catalog,
  children,
}: {
  catalog: Catalog;
  children: React.ReactNode;
}) {
  return <CatalogContext value={catalog}>{children}</CatalogContext>;
}

export function useCatalog() {
  return use(CatalogContext);
}

/** Product lookup by id. */
export function useProductMap() {
  const { products } = useCatalog();
  return useMemo(() => new Map<string, Product>(products.map((p) => [p.id, p])), [products]);
}
