import type { Metadata, Viewport } from "next";
import {
  Instrument_Serif,
  Instrument_Sans,
  IBM_Plex_Sans_Arabic,
  Geist_Mono,
} from "next/font/google";
import "./globals.css";

/* IBAL LUMEN type system — Latin and Arabic are first-class citizens.
   One sans carries the interface, one serif carries the voice,
   one Arabic family carries it in equal measure, one mono carries data. */

const sans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const serif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

/* Arabic ships only the weights the interface actually uses
   (300 light, 400 regular, 600 semibold) — every unused weight
   was bytes on the wire for nothing. */
const arabic = IBM_Plex_Sans_Arabic({
  weight: ["400", "600"], // 300 dropped — two files fewer on every load, the light weight appears nowhere at reading sizes
  subsets: ["arabic"],
  variable: "--font-arabic",
  display: "swap",
});

const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://ibal-academy.vercel.app"),
  title: "IBAL — Learning in the Light",
  description:
    "The AI-native global ecosystem for Islamic learning, community and knowledge. Noor is always with you.",
  manifest: "/manifest.webmanifest",
  applicationName: "IBAL",
  /* THE FRESHNESS MARKER (P0-2): the commit this build was made from,
     spoken by the build itself. VERCEL_GIT_COMMIT_SHA is set for every
     Vercel deployment (CLI deploys carry the local HEAD, git-connected
     deploys carry the pushed commit); a local build says so honestly.
     verify_prod_matches_head.mjs reads exactly this tag — a build whose
     marker is missing or wrong is drift by definition. */
  other: {
    "ibal:build-commit": process.env.VERCEL_GIT_COMMIT_SHA ?? "local-build",
  },
  keywords: ["IBAL", "Islamic learning", "Arabic", "Quran", "Noor AI", "halaqah", "learning community"],
  appleWebApp: {
    capable: true,
    title: "IBAL",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    type: "website",
    siteName: "IBAL",
    url: "/",
    title: "IBAL — Learning in the Light",
    description:
      "Learn · Community · Live · Noor AI — the AI-native ecosystem for Islamic learning, with sources cited and numbers never invented.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "IBAL — Learning, in the light." }],
  },
  alternates: { canonical: "/" },
  twitter: {
    card: "summary_large_image",
    title: "IBAL — Learning in the Light",
    description: "Learn · Community · Live · Noor AI — the AI-native ecosystem for Islamic learning.",
    images: ["/og.png"],
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${serif.variable} ${arabic.variable} ${mono.variable}`}
    >
      <body>
        {children}
      </body>
    </html>
  );
}
