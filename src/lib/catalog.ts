import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./db";
import type { MediaConfig } from "./media";
import type { Catalog, Product, StoreConfig } from "./products";

/** Cache tags. Admin mutations call updateTag() with these so changes show immediately. */
export const TAGS = {
  catalog: "catalog",
  storeConfig: "store-config",
} as const;

type DbProduct = Awaited<ReturnType<typeof queryProducts>>[number];

function queryProducts() {
  return prisma.product.findMany({
    where: { active: true },
    include: {
      category: { select: { slug: true } },
      options: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: [{ featured: "desc" }, { createdAt: "asc" }],
  });
}

function toProduct(p: DbProduct): Product {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category.slug,
    image: p.image,
    price: p.options.length ? Math.min(...p.options.map((o) => o.price)) : p.price,
    compareAt: p.compareAt ?? undefined,
    options: p.options.length
      ? p.options.map((o) => ({ id: o.id, label: o.label, price: o.price }))
      : undefined,
    description: p.description,
    featured: p.featured,
    popular: p.popular,
  };
}

/** Every active product and every category, for the storefront. */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");

  const [categories, products] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { slug: true, name: true, image: true },
    }),
    queryProducts(),
  ]);
  return { categories, products: products.map(toProduct) };
}

export async function getProduct(slug: string) {
  const { products } = await getCatalog();
  return products.find((p) => p.slug === slug);
}

export async function getStoreConfig(): Promise<StoreConfig> {
  "use cache";
  cacheTag(TAGS.storeConfig);
  cacheLife("hours");

  const [settings, zones] = await Promise.all([
    prisma.storeSettings.findUnique({ where: { id: 1 } }),
    prisma.deliveryZone.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, fee: true },
    }),
  ]);
  return {
    whatsappNumber: settings?.whatsappNumber ?? "",
    pickupAddress: settings?.pickupAddress ?? "",
    pickupHours: settings?.pickupHours ?? "",
    pickupEnabled: settings?.pickupEnabled ?? true,
    deliveryEnabled: settings?.deliveryEnabled ?? true,
    freeDeliveryThreshold: settings?.freeDeliveryThreshold ?? null,
    zones,
    paystackEnabled: Boolean(process.env.PAYSTACK_SECRET_KEY),
  };
}

/** Where images are served from. Changes when ImageKit is set up or the bundled photos are synced. */
export async function getMediaConfig(): Promise<MediaConfig> {
  "use cache";
  cacheTag(TAGS.storeConfig);
  cacheLife("hours");

  const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT?.replace(/\/$/, "") || null;
  if (!urlEndpoint) return { urlEndpoint: null, siteImagesOnImageKit: false };
  const settings = await prisma.storeSettings.findUnique({
    where: { id: 1 },
    select: { imagesMigratedTo: true },
  });
  return { urlEndpoint, siteImagesOnImageKit: settings?.imagesMigratedTo === urlEndpoint };
}
