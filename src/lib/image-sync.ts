// Copies the photos bundled in /public/images to ImageKit and points products and
// categories at the ImageKit copies. Runs automatically, and only does work once:
//  - on server start (src/instrumentation.ts), for local and self-hosted servers
//  - before `next build` (scripts/sync-images.ts), for hosts like Vercel where
//    /public isn't on the server's disk at runtime
// It's a no-op until IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT are set.
// Not "server-only" because the build script runs outside Next.js.

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import ImageKit, { toFile } from "@imagekit/nodejs";
import type { PrismaClient } from "../generated/prisma/client";
import { SITE_IMAGE_FOLDER, imageKitUrlForLocal, isLocalImage } from "./media";

type Logger = Pick<Console, "info" | "error">;

export function imageKitEndpoint() {
  return process.env.IMAGEKIT_URL_ENDPOINT?.replace(/\/$/, "") || null;
}

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

/**
 * @returns "unconfigured" | "up-to-date" | "synced" | "failed"
 */
export async function syncBundledImagesToImageKit(prisma: PrismaClient, log: Logger = console) {
  const endpoint = imageKitEndpoint();
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!endpoint || !privateKey) return "unconfigured" as const;

  try {
    const [settings, localProducts, localCategories] = await Promise.all([
      prisma.storeSettings.findUnique({ where: { id: 1 }, select: { imagesMigratedTo: true } }),
      prisma.product.findMany({ where: { image: { startsWith: "/images/" } }, select: { id: true, image: true } }),
      prisma.category.findMany({ where: { image: { startsWith: "/images/" } }, select: { id: true, image: true } }),
    ]);
    if (settings?.imagesMigratedTo === endpoint && !localProducts.length && !localCategories.length) {
      return "up-to-date" as const;
    }

    const dir = path.join(process.cwd(), "public", "images");
    let files: string[];
    try {
      files = (await readdir(dir)).filter((f) => MIME[path.extname(f).toLowerCase()]);
    } catch {
      // /public isn't on disk here (e.g. a serverless function). The build step handles it.
      return "failed" as const;
    }

    log.info(`[imagekit] copying ${files.length} bundled images to ImageKit…`);
    const client = new ImageKit({ privateKey });
    const uploaded = new Set<string>();
    let failures = 0;

    // A few at a time. Fixed names with overwrite make re-runs safe.
    const queue = [...files];
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let name = queue.shift(); name; name = queue.shift()) {
          try {
            const bytes = await readFile(path.join(dir, name));
            await client.files.upload({
              file: await toFile(bytes, name, { type: MIME[path.extname(name).toLowerCase()] }),
              fileName: name,
              folder: SITE_IMAGE_FOLDER,
              useUniqueFileName: false,
              overwriteFile: true,
            });
            uploaded.add(`/images/${name}`);
          } catch (err) {
            failures++;
            log.error(`[imagekit] could not upload ${name}:`, err);
          }
        }
      }),
    );

    // Repoint database rows whose photo is now on ImageKit.
    for (const p of localProducts) {
      if (isLocalImage(p.image) && uploaded.has(p.image)) {
        await prisma.product.updateMany({
          where: { id: p.id, image: p.image },
          data: { image: imageKitUrlForLocal(endpoint, p.image) },
        });
      }
    }
    for (const c of localCategories) {
      if (c.image && isLocalImage(c.image) && uploaded.has(c.image)) {
        await prisma.category.updateMany({
          where: { id: c.id, image: c.image },
          data: { image: imageKitUrlForLocal(endpoint, c.image) },
        });
      }
    }

    if (failures) {
      log.error(`[imagekit] ${failures} image(s) failed; will retry on the next start or build.`);
      return "failed" as const;
    }
    await prisma.storeSettings.upsert({
      where: { id: 1 },
      update: { imagesMigratedTo: endpoint },
      create: { id: 1, imagesMigratedTo: endpoint },
    });
    log.info(`[imagekit] done: ${uploaded.size} images now served from ImageKit.`);
    return "synced" as const;
  } catch (err) {
    log.error("[imagekit] image sync failed:", err);
    return "failed" as const;
  }
}
