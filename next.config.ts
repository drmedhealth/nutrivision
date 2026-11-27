import type { NextConfig } from "next";

/**
 * NutriVision is a fully client-side app. `output: "export"` emits a static
 * site into `out/` that can be hosted on any static host (Render, Netlify,
 * GitHub Pages...). There are no API routes, server actions or proxies.
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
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
