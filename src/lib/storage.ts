import "server-only";
import ImageKit from "@imagekit/nodejs";

// Product and category photos are stored on ImageKit (imagekit.io), which also
// serves them from its CDN. Needs IMAGEKIT_PRIVATE_KEY (server-only, never expose
// it) and IMAGEKIT_URL_ENDPOINT, e.g. https://ik.imagekit.io/your_imagekit_id

const MAX_BYTES = 4 * 1024 * 1024;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export class UploadError extends Error {}

function config() {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT?.replace(/\/$/, "");
  return privateKey && urlEndpoint ? { privateKey, urlEndpoint } : null;
}

export const uploadsEnabled = () => config() !== null;

let client: ImageKit | null = null;

/** Image URLs the storefront can render: bundled /images/… files or our ImageKit account. */
export function isAllowedImageUrl(src: string) {
  if (/^\/images\/[\w.-]+$/.test(src)) return true;
  const endpoint = process.env.IMAGEKIT_URL_ENDPOINT?.replace(/\/$/, "");
  return Boolean(endpoint && src.startsWith(`${endpoint}/`));
}

export async function uploadImage(file: File, folder = "products") {
  const cfg = config();
  if (!cfg) {
    throw new UploadError(
      "Image uploads aren't set up yet. Add IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT to your environment.",
    );
  }
  if (!TYPES.has(file.type)) throw new UploadError("Please upload a JPG, PNG, WebP or AVIF image.");
  if (file.size > MAX_BYTES) throw new UploadError("Images must be 4MB or smaller.");

  client ??= new ImageKit({ privateKey: cfg.privateKey });
  try {
    const res = await client.files.upload({
      file,
      fileName: file.name || "photo",
      folder: `/tedose/${folder}`,
      useUniqueFileName: true,
    });
    if (!res.filePath) throw new Error("ImageKit returned no file path");
    return `${cfg.urlEndpoint}${res.filePath}`;
  } catch (err) {
    console.error("[imagekit] upload failed:", err);
    throw new UploadError("The image upload failed. Please try again.");
  }
}
