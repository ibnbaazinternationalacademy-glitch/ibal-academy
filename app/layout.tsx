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

const arabic = IBM_Plex_Sans_Arabic({
  weight: ["300", "400", "500", "600", "700"],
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
  title: "IBAL Design Language — Lumen v1.0",
  description:
    "The official design language of IBAL. Light is the material, dark is the canvas, motion is the breath. The foundation for every IBAL surface, component and interaction.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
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
