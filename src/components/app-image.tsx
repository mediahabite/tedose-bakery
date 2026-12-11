"use client";

import { createContext, use } from "react";
import NextImage, { type ImageProps } from "next/image";
import { Image as IKImage } from "@imagekit/next";
import { imageKitUrlForLocal, isLocalImage, type MediaConfig } from "@/lib/media";

const MediaContext = createContext<MediaConfig>({ urlEndpoint: null, siteImagesOnImageKit: false });

export function MediaProvider({ config, children }: { config: MediaConfig; children: React.ReactNode }) {
  return <MediaContext value={config}>{children}</MediaContext>;
}

/**
 * Every image on the site goes through this. ImageKit photos render with
 * @imagekit/next, so ImageKit resizes and converts them (WebP/AVIF) on its CDN.
 * Bundled /images photos switch to their ImageKit copies automatically once
 * they've been synced; until then they use next/image as before.
 */
export function AppImage({ src, ...props }: Omit<ImageProps, "src"> & { src: string }) {
  const { urlEndpoint, siteImagesOnImageKit } = use(MediaContext);

  let finalSrc = src;
  if (urlEndpoint && siteImagesOnImageKit && isLocalImage(src)) {
    finalSrc = imageKitUrlForLocal(urlEndpoint, src);
  }

  if (urlEndpoint && finalSrc.startsWith(`${urlEndpoint}/`)) {
    return <IKImage {...props} src={finalSrc} urlEndpoint={urlEndpoint} />;
  }
  return <NextImage {...props} src={finalSrc} />;
}
