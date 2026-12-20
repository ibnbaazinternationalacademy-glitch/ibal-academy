"use client";

import { Section, Plinth } from "@/lib/motion";
import { Button, IconButton, Field, SearchExpand, Chip, Avatar } from "@/components/ui/controls";
import { CourseCard, PostCard, Comments, GalleryCell } from "@/components/ui/content";
import { VideoPlayer, LiveRoom } from "@/components/ui/media";
import { ProfileCard, Messaging } from "@/components/ui/social";
import NoorPanel from "@/components/ui/noor-panel";
import BottomDock from "@/components/ui/BottomDock";
import { Heart, Bell, Search } from "lucide-react";

/* ============================================================
   COMPONENT GALLERY — the grammar, as living specimens.
   Every future IBAL screen is assembled from these pieces.
   ============================================================ */

export default function ComponentsGallery() {
  return (
    <Section
      id="components"
      index="08"
      kicker="Component System"
      title={
        <>
          The component <span className="italic text-[var(--noor)]">grammar.</span>
        </>
      }
      lede="Every reusable element, designed before any screen exists. They share one light, one glass, one rhythm — a button and a live classroom belong to the same language. Build only with these; extend only in their spirit."
    >
      <div className="grid grid-cols-1 items-start gap-x-10 gap-y-14 lg:grid-cols-2">
        {/* buttons */}
        <GalleryCell label="Buttons" note="PRIMARY · NOOR · GLASS · GHOST">
          <Plinth label="" pad="p-8">
            <div className="flex flex-wrap items-center gap-4">
              <Button>Begin lesson</Button>
              <Button variant="noor">Ask Noor</Button>
              <Button variant="glass">Saved</Button>
              <Button variant="ghost">Skip for now</Button>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Button size="sm">Small</Button>
              <IconButton icon={Search} label="Search" />
              <IconButton icon={Bell} label="Notifications" active />
              <IconButton icon={Heart} label="Liked" tone="noor" />
              <Chip>⌘K TO COMMAND</Chip>
            </div>
          </Plinth>
        </GalleryCell>

        {/* fields */}
        <GalleryCell label="Inputs" note="RECESSED WELLS · LIGHT ON FOCUS">
          <Plinth label="" pad="p-8">
            <div className="flex flex-col gap-6">
              <Field label="Full name" placeholder="Maryam Khalil" />
              <Field label="Email" placeholder="you@ibal.app" hint="WORK OR PERSONAL" />
            </div>
          </Plinth>
        </GalleryCell>

        {/* search */}
        <GalleryCell label="Search" note="ONE GESTURE · THE FIELD OPENS LIKE A BREATH" className="lg:col-span-2">
          <Plinth label="" pad="p-10" >
            <div className="mx-auto max-w-[620px] pb-2 pt-2">
              <SearchExpand />
              <p className="mono mt-8 text-center text-[0.58rem] tracking-[0.2em] text-[var(--l-20)]">
                CLICK THE FIELD — SUGGESTIONS MATERIALISE, NEVER POP
              </p>
            </div>
          </Plinth>
        </GalleryCell>

        {/* dock */}
        <GalleryCell label="Bottom bar — handheld" note="FLOATING GLASS DOCK">
          <Plinth label="" pad="p-8">
            <BottomDock />
          </Plinth>
        </GalleryCell>

        {/* avatars & chips */}
        <GalleryCell label="People & signals" note="THE SMALLEST CITIZENS">
          <Plinth label="" pad="p-8">
            <div className="flex flex-wrap items-center gap-5">
              <Avatar initials="AH" size={56} tone="noor" />
              <Avatar initials="MK" size={44} />
              <Avatar initials="YS" size={36} />
              <Avatar initials="SO" size={28} />
              <span className="hairline-v h-10 mx-1" />
              <Chip tone="live">● LIVE NOW</Chip>
              <Chip tone="noor">NOOR NOTES</Chip>
              <Chip>12 OF 24</Chip>
            </div>
          </Plinth>
        </GalleryCell>

        {/* video player */}
        <GalleryCell label="Video player" note="CONTROLS REST ON GLASS · PROGRESS IS LIGHT" className="lg:col-span-2">
          <VideoPlayer />
        </GalleryCell>

        {/* course card */}
        <GalleryCell label="Course card" note="A LESSON IS A PLACE LIGHT HAS ENTERED" className="lg:col-span-2">
          <div className="mx-auto max-w-[760px]">
            <CourseCard />
          </div>
        </GalleryCell>

        {/* post + comments */}
        <GalleryCell label="Community post" note="VOICES AT REST">
          <PostCard />
        </GalleryCell>
        <GalleryCell label="Comments" note="REPLIES ARRIVE LIKE LINES OF LIGHT">
          <Plinth label="" pad="p-7">
            <Comments />
          </Plinth>
        </GalleryCell>

        {/* profile + messaging */}
        <GalleryCell label="Profile" note="A PERSON, PRESENTED LIKE A PLACE">
          <ProfileCard />
        </GalleryCell>
        <GalleryCell label="Messaging" note="TWO CURRENTS OF LIGHT">
          <Messaging />
        </GalleryCell>

        {/* live room */}
        <GalleryCell label="Live classroom" note="A GATHERING, HELD IN LIGHT" className="lg:col-span-2">
          <LiveRoom />
        </GalleryCell>

        {/* noor panel */}
        <GalleryCell label="Noor panel" note="THE AI SURFACE — ASK, AND IT ANSWERS WITH SOURCES" className="lg:col-span-2">
          <NoorPanel />
        </GalleryCell>
      </div>
    </Section>
  );
}
