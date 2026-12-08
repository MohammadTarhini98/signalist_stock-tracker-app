import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Off for now: with Next 16.4.6, Partial Prefetching makes dev-time instant
  // validation report the (root) and (auth) route-group layouts as "dropped"
  // on every page, even when those layouts are fully static. `false` keeps the
  // standard Cache Components prefetch behavior. Re-test when upgrading Next.
  partialPrefetching: false,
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
