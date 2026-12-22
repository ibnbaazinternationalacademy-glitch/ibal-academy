import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    /* tree-shake the icon and motion barrels — smaller first load,
       faster paint on every device */
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

export default nextConfig;
