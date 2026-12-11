"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { useCatalog } from "@/components/catalog-provider";
import { categoryCount, priceRange } from "@/lib/products";

const SORTS = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  name: "Name: A–Z",
} as const;
type Sort = keyof typeof SORTS;

export function ShopBrowser() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { categories, products } = useCatalog();

  const category = params.get("category") ?? "";
  const q = params.get("q") ?? "";
  const sort = (params.get("sort") as Sort) in SORTS ? (params.get("sort") as Sort) : "featured";

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  let list = products.filter(
    (p) =>
      (!category || p.category === category) &&
      (!q || `${p.name} ${p.description}`.toLowerCase().includes(q.toLowerCase())),
  );
  if (sort === "price-asc") list = [...list].sort((a, b) => priceRange(a)[0] - priceRange(b)[0]);
  if (sort === "price-desc") list = [...list].sort((a, b) => priceRange(b)[0] - priceRange(a)[0]);
  if (sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="space-y-4 lg:space-y-6">
        <div className="rounded-lg bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold">Search</h2>
          <form
            className="relative mt-3"
            onSubmit={(e) => {
              e.preventDefault();
              update("q", String(new FormData(e.currentTarget).get("q") ?? "").trim());
            }}
          >
            <input
              key={q}
              name="q"
              defaultValue={q}
              placeholder="Search products…"
              className="input pr-10"
              aria-label="Search products"
            />
            <button
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-brand-600"
              aria-label="Search"
            >
              <Search className="size-4" />
            </button>
          </form>
        </div>
        <div className="rounded-lg bg-white p-3 shadow-sm lg:p-5">
          <h2 className="sr-only text-sm font-bold lg:not-sr-only">Categories</h2>
          <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:mt-3 lg:block lg:space-y-1 lg:overflow-visible lg:p-0">
            <CategoryButton
              active={!category}
              label="All products"
              count={products.length}
              onClick={() => update("category", "")}
            />
            {categories.map((c) => (
              <CategoryButton
                key={c.slug}
                active={category === c.slug}
                label={c.name}
                count={categoryCount(products, c.slug)}
                onClick={() => update("category", c.slug)}
              />
            ))}
          </ul>
        </div>
      </aside>

      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-neutral-600">
            Showing <strong>{list.length}</strong> {list.length === 1 ? "product" : "products"}
            {q && (
              <>
                {" "}
                for “<strong>{q}</strong>”{" "}
                <button
                  className="text-brand-600 underline"
                  onClick={() => update("q", "")}
                >
                  clear
                </button>
              </>
            )}
          </p>
          <label className="flex items-center gap-2 text-sm text-neutral-600">
            Sort by
            <select
              value={sort}
              onChange={(e) => update("sort", e.target.value === "featured" ? "" : e.target.value)}
              className="input !w-auto !py-2"
            >
              {Object.entries(SORTS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {list.length ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {list.map((p) => (
              <ProductCard key={p.id} product={p} size="sm" />
            ))}
          </div>
        ) : (
          <div className="rounded-lg bg-white p-12 text-center text-neutral-500 shadow-sm">
            No products match your search. Try another word or category.
          </div>
        )}
      </div>
    </div>
  );
}

function CategoryButton({
  active,
  label,
  count,
  onClick,
}: {
  active: boolean;
  label: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <li className="shrink-0">
      <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center justify-between gap-3 whitespace-nowrap rounded-md px-3 py-2 text-left text-sm transition ${
          active ? "bg-brand-600 font-semibold text-white" : "text-neutral-700 hover:bg-brand-50"
        }`}
      >
        {label}
        <span className={`text-xs ${active ? "text-brand-100" : "text-neutral-400"}`}>{count}</span>
      </button>
    </li>
  );
}
