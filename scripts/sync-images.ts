// Runs before `next build` (see package.json). Copies bundled photos to ImageKit
// once ImageKit is configured, so a deploy ships with ImageKit image URLs.
// Never fails the build: any problem is logged and retried on the next build/start.
import "dotenv/config";
import { syncBundledImagesToImageKit } from "../src/lib/image-sync";
import { createPrismaClient } from "../src/lib/prisma-client";

async function main() {
  if (!process.env.IMAGEKIT_PRIVATE_KEY || !process.env.IMAGEKIT_URL_ENDPOINT) {
    console.info("[imagekit] not configured, skipping image sync.");
    return;
  }
  const prisma = createPrismaClient(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const result = await syncBundledImagesToImageKit(prisma);
    console.info(`[imagekit] image sync: ${result}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => console.error("[imagekit] image sync skipped:", err));
