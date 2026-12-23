import type { NextConfig } from "next";

/* dev and production keep separate build homes — a dev recompile may
   never clobber the artifacts a running production server reads. */
const distDir = process.env.IBAL_PROD_BUILD ? ".next-prod" : ".next";

const nextConfig: NextConfig = {
  distDir,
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
