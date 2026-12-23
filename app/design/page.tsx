import type { Metadata } from "next";
import TopBar from "@/components/chrome/TopBar";
import DesignProvider from "@/components/app/DesignProvider";
import Hero from "@/components/sections/Hero";
import Principles from "@/components/sections/Principles";
import ColourSystem from "@/components/sections/ColourSystem";
import LightSystem from "@/components/sections/LightSystem";
import GlassSystem from "@/components/sections/GlassSystem";
import Typography from "@/components/sections/Typography";
import MotionSystem from "@/components/sections/MotionSystem";
import NoorPresence from "@/components/sections/NoorPresence";
import ComponentsGallery from "@/components/sections/ComponentsGallery";
import LumenLab from "@/components/sections/LumenLab";
import LiveLab from "@/components/sections/LiveLab";
import ShortsLab from "@/components/sections/ShortsLab";
import OnboardingLab from "@/components/sections/OnboardingLab";
import ChatLab from "@/components/sections/ChatLab";
import GestureLab from "@/components/sections/GestureLab";
import MediaLab from "@/components/sections/MediaLab";
import Composition from "@/components/sections/Composition";
import Closing from "@/components/sections/Closing";

/* ============================================================
   IBAL DESIGN LANGUAGE — LUMEN v1.0
   The living specification. Kept permanently at /design.
   Every product screen inherits from it. No exceptions.
   ============================================================ */

export const metadata: Metadata = {
  title: "IBAL Design Language — Lumen v1.0",
  description:
    "The official design language of IBAL. Light is the material, dark is the canvas, motion is the breath.",
  robots: { index: false, follow: false },
};

export default function DesignPage() {
  return (
    <DesignProvider>
      <main className="relative min-h-screen bg-[var(--s-abyss)]">
        <TopBar />
        <Hero />
        <div className="relative">
          <Principles />
          <ColourSystem />
          <LightSystem />
          <GlassSystem />
          <Typography />
          <MotionSystem />
          <NoorPresence />
          <ComponentsGallery />
          <LumenLab />
          <LiveLab />
          <ShortsLab />
          <OnboardingLab />
          <ChatLab />
          <GestureLab />
          <MediaLab />
          <Composition />
        </div>
        <Closing />
      </main>
    </DesignProvider>
  );
}
