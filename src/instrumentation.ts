export async function register() {
  // Copy bundled photos to ImageKit the first time the server starts with
  // ImageKit configured. Runs in the background so startup isn't delayed.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (!process.env.IMAGEKIT_PRIVATE_KEY || !process.env.IMAGEKIT_URL_ENDPOINT) return;

  const [{ syncBundledImagesToImageKit }, { createPrismaClient }] = await Promise.all([
    import("./lib/image-sync"),
    import("./lib/prisma-client"),
  ]);
  const prisma = createPrismaClient();
  void syncBundledImagesToImageKit(prisma)
    .then(async (result) => {
      if (result !== "synced") return;
      // Show the new URLs right away instead of when the cached catalog next expires.
      try {
        const { revalidateTag } = await import("next/cache");
        revalidateTag("catalog", { expire: 0 });
        revalidateTag("store-config", { expire: 0 });
      } catch {
        console.info("[imagekit] the shop will pick up the new image URLs within the hour.");
      }
    })
    .finally(() => prisma.$disconnect());
}
