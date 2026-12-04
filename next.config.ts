import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fully client-side app: exported as static files and hosted on Cloudflare Pages.
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
