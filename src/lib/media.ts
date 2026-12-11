// Client-safe helpers for where images live. Bundled photos in /public/images are
// copied to ImageKit under SITE_IMAGE_FOLDER (see src/lib/image-sync.ts), keeping
// their file names, so "/images/x.jpg" maps to "<endpoint>/tedose/site/x.jpg".

export const SITE_IMAGE_FOLDER = "/tedose/site";

export type MediaConfig = {
  /** ImageKit URL endpoint, or null when ImageKit isn't configured. */
  urlEndpoint: string | null;
  /** True once the bundled /images photos have been copied to ImageKit. */
  siteImagesOnImageKit: boolean;
};

export function isLocalImage(src: string) {
  return /^\/images\/[\w.-]+$/.test(src);
}

export function imageKitUrlForLocal(urlEndpoint: string, src: string) {
  return `${urlEndpoint}${SITE_IMAGE_FOLDER}/${src.slice("/images/".length)}`;
}
