import type { NextConfig } from "next";

// Product photos uploaded from /admin live on ImageKit.
const imagekitHost = process.env.IMAGEKIT_URL_ENDPOINT
  ? new URL(process.env.IMAGEKIT_URL_ENDPOINT).hostname
  : "ik.imagekit.io";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: imagekitHost, pathname: "/**" },
    ],
  },
  async redirects() {
    // The old placeholder page; customers now sign in under /account.
    return [{ source: "/login", destination: "/account/login", permanent: true }];
  },
  experimental: {
    serverActions: {
      // Product photo uploads go through a Server Action (images are capped at 4MB).
      bodySizeLimit: "5mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
