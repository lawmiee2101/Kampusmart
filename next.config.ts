import type { NextConfig } from "next";

// Next.js settings for the whole project
const nextConfig: NextConfig = {
  // Let phones and laptops on the same Wi-Fi open the dev server through the
  // "Network" link (e.g. http://192.168.1.5:3000). Without this, Next.js blocks
  // the page's JavaScript for any address that isn't localhost, so the page
  // shows up half-empty and nothing loads.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],

  experimental: {
    // Only load the parts of these big packages that we actually use.
    optimizePackageImports: ["radix-ui", "recharts", "embla-carousel-react"],
  },

  images: {
    // Serve smaller, modern image files to the browser.
    formats: ["image/avif", "image/webp"],
  },

  // Lets Turbopack (the fast dev bundler) run Tailwind on our CSS files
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
