// Client-safe catalog types and pricing helpers. The catalog itself lives in the
// database and is loaded on the server by src/lib/catalog.ts.

export type Category = {
  slug: string;
  name: string;
  image: string | null;
};

export type ProductOption = {
  id: string;
  label: string;
  price: number; // Naira
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string; // category slug
  image: string;
  price: number; // Naira, used when the product has no options
  compareAt?: number; // original price, shows a discount badge
  options?: ProductOption[];
  description: string;
  featured: boolean;
  popular: boolean;
};

export type Catalog = { categories: Category[]; products: Product[] };

export type DeliveryZone = { id: string; name: string; fee: number };

export type StoreConfig = {
  whatsappNumber: string;
  pickupAddress: string;
  pickupHours: string;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  freeDeliveryThreshold: number | null;
  zones: DeliveryZone[];
  paystackEnabled: boolean;
};

export type Fulfillment = "PICKUP" | "DELIVERY";

// Stock photography from Unsplash (unsplash.com/license) in /public/images.
const img = (id: string) => `/images/${id}.jpg`;

export const IMAGES = {
  hero: img("1568254183919-78a4f43a2877"),
  bakeryDisplay: img("1517433670267-08bbd4be890f"),
  kneading: img("1517686469429-8bdb88b9f907"),
  bakeryInterior: img("1587241321921-91a834d6d191"),
};

export function categoryCount(products: Product[], slug: string) {
  return products.filter((p) => p.category === slug).length;
}

/** Lowest and highest price a product can sell for. */
export function priceRange(p: Product): [number, number] {
  if (!p.options?.length) return [p.price, p.price];
  const prices = p.options.map((o) => o.price);
  return [Math.min(...prices), Math.max(...prices)];
}

/** Resolve the unit price of a product + option. Returns undefined for an invalid option. */
export function unitPrice(p: Product, optionId?: string): number | undefined {
  if (!p.options?.length) return optionId ? undefined : p.price;
  const opt = p.options.find((o) => o.id === optionId);
  return opt?.price;
}

export function discountPercent(p: Product) {
  if (!p.compareAt || p.compareAt <= p.price) return 0;
  return Math.round(((p.compareAt - p.price) / p.compareAt) * 100);
}

/**
 * Delivery fee for an order. Pickup is always free; delivery costs the zone's fee
 * unless the subtotal reaches the store's free-delivery threshold.
 */
export function deliveryFee(
  subtotal: number,
  fulfillment: Fulfillment,
  zoneFee: number,
  freeDeliveryThreshold: number | null,
) {
  if (fulfillment === "PICKUP" || subtotal === 0) return 0;
  if (freeDeliveryThreshold !== null && subtotal >= freeDeliveryThreshold) return 0;
  return zoneFee;
}

export function formatNaira(amount: number) {
  return "₦" + amount.toLocaleString("en-NG", { maximumFractionDigits: 0 });
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
