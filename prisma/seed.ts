// Seeds the starter catalog, Lagos delivery zones, store settings and the first
// admin account. Safe to run more than once: existing rows are left alone.
//   npm run db:seed
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import data from "./seed-data.json";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL }),
});

// Starter fees in Naira. Edit them any time at /admin/delivery-zones.
const LAGOS_ZONES: [string, number][] = [
  ["Yaba", 2500],
  ["Surulere", 2500],
  ["Ikeja", 2500],
  ["Maryland", 2500],
  ["Gbagada", 2500],
  ["Ogudu / Ojota", 2500],
  ["Magodo", 3000],
  ["Lagos Island", 3000],
  ["Ikoyi", 3500],
  ["Victoria Island", 3500],
  ["Lekki Phase 1", 3500],
  ["Apapa", 3500],
  ["Festac", 3500],
  ["Ikotun / Egbeda", 3500],
  ["Ajah", 4500],
  ["Sangotedo", 5000],
  ["Ikorodu", 5000],
];

async function main() {
  // Categories
  const categoryIds = new Map<string, string>();
  for (const [i, c] of data.categories.entries()) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: { slug: c.slug, name: c.name, image: c.image, sortOrder: i },
    });
    categoryIds.set(c.slug, row.id);
  }

  // Products
  for (const p of data.products as SeedProduct[]) {
    const exists = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (exists) continue;
    await prisma.product.create({
      data: {
        slug: p.slug,
        name: p.name,
        description: p.description,
        image: p.image,
        price: p.price,
        compareAt: p.compareAt ?? null,
        featured: p.featured ?? false,
        popular: p.popular ?? false,
        categoryId: categoryIds.get(p.category)!,
        options: p.options
          ? { create: p.options.map((o, i) => ({ label: o.label, price: o.price, sortOrder: i })) }
          : undefined,
      },
    });
  }

  // Delivery zones
  for (const [i, [name, fee]] of LAGOS_ZONES.entries()) {
    await prisma.deliveryZone.upsert({
      where: { name },
      update: {},
      create: { name, fee, sortOrder: i },
    });
  }

  // Store settings
  await prisma.storeSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, freeDeliveryThreshold: 50000, pickupHours: "Mon–Sat, 8am – 7pm" },
  });

  // First admin
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email) {
    await prisma.adminUser.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name: "Admin",
        passwordHash: password ? await bcrypt.hash(password, 12) : null,
      },
    });
    console.log(`Admin account ready: ${email}`);
  } else {
    console.warn("ADMIN_EMAIL is not set, so no admin account was created.");
  }

  const [products, zones] = await Promise.all([
    prisma.product.count(),
    prisma.deliveryZone.count(),
  ]);
  console.log(`Seeded: ${products} products, ${zones} delivery zones.`);
}

type SeedProduct = {
  slug: string;
  name: string;
  description: string;
  image: string;
  price: number;
  compareAt?: number;
  featured?: boolean;
  popular?: boolean;
  category: string;
  options?: { label: string; price: number }[];
};

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
