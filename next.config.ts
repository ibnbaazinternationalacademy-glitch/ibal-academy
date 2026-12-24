import type { NextConfig } from "next";

/* dev and production keep separate build homes — a dev recompile may
   never clobber the artifacts a running production server reads. */
const distDir = process.env.IBAL_PROD_BUILD ? ".next-prod" : ".next";

/* the platform's own doors — Supabase (auth, REST, realtime, storage)
   and the one honest third-party fetch (the weather's open data) */
const SUPA = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/^https?:\/\//, "").replace(/\/$/, "") ?? "tzzwxykmmqprdqqwzlub.supabase.co";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(self)" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      `connect-src 'self' https://${SUPA} wss://${SUPA} https://api.open-meteo.com`,
      "img-src 'self' data: blob: https:",
      "media-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "worker-src 'self' blob:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  distDir,
  devIndicators: false,
  poweredByHeader: false,
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  experimental: {
    /* tree-shake the icon and motion barrels — smaller first load,
       faster paint on every device */
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

export default nextConfig;
