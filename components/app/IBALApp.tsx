"use client";

import { AnimatePresence, MotionConfig } from "framer-motion";
import { useEffect } from "react";
import { IBALProvider, useIBAL, baseRoute } from "@/lib/store";
import Ambient from "./Ambient";
import Shell from "./Shell";
import NoorOverlay from "./NoorOverlay";
import { Screen, Toaster } from "./kit";
import { NoorDot } from "@/components/noor/NoorOrb";

import EntryFlow from "@/components/screens/entry/EntryFlow";
import HomeScreen from "@/components/screens/home/HomeScreen";
import SocialScreen from "@/components/screens/social/SocialScreen";
import CreatorProfile from "@/components/screens/social/CreatorProfile";
import ReelsScreen from "@/components/screens/social/ReelsScreen";
import LearnScreen from "@/components/screens/learn/LearnScreen";
import CourseDetail from "@/components/screens/learn/CourseDetail";
import LessonScreen from "@/components/screens/learn/LessonScreen";
import QuizScreen from "@/components/screens/learn/QuizScreen";
import LiveScreen from "@/components/screens/live/LiveScreen";
import WaitingRoom from "@/components/screens/live/WaitingRoom";
import LiveClassroom from "@/components/screens/live/LiveClassroom";
import ReplayScreen from "@/components/screens/live/ReplayScreen";
import GroupsScreen from "@/components/screens/groups/GroupsScreen";
import GroupDetail from "@/components/screens/groups/GroupDetail";
import ClassroomScreen from "@/components/screens/classroom/ClassroomScreen";
import LibraryScreen from "@/components/screens/library/LibraryScreen";
import ReaderScreen from "@/components/screens/library/ReaderScreen";
import QuranScreen from "@/components/screens/quran/QuranScreen";
import SurahScreen from "@/components/screens/quran/SurahScreen";
import ProfileScreen from "@/components/screens/profile/ProfileScreen";
import SettingsScreen from "@/components/screens/profile/SettingsScreen";
import InstitutionScreen from "@/components/screens/institution/InstitutionScreen";

/* ============================================================
   IBAL — the application root.
   One ambient field, one shell, one current screen.
   Screens arrive with Lumen motion; nothing ever pops.
   ============================================================ */

function BootVeil() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--s-abyss)]">
      <div className="anim-breathe"><NoorDot size={12} /></div>
    </div>
  );
}

function renderScreen(route: string, param: string | undefined) {
  if (route.startsWith("social/profile")) return <CreatorProfile id={param ?? "mk"} />;
  if (route.startsWith("social/reels")) return <ReelsScreen />;
  if (route.startsWith("learn/course")) return <CourseDetail id={param ?? "mulk"} />;
  if (route.startsWith("learn/lesson")) return <LessonScreen id={param ?? "mulk"} />;
  if (route.startsWith("learn/quiz")) return <QuizScreen />;
  if (route.startsWith("live/waiting")) return <WaitingRoom />;
  if (route.startsWith("live/room")) return <LiveClassroom />;
  if (route.startsWith("live/replay")) return <ReplayScreen />;
  if (route.startsWith("groups/detail")) return <GroupDetail id={param ?? "g1"} />;
  if (route.startsWith("library/reader")) return <ReaderScreen id={param ?? "b2"} />;
  if (route.startsWith("quran/surah")) return <SurahScreen n={Number(param ?? 1)} />;
  if (route.startsWith("profile/settings")) return <SettingsScreen />;
  switch (route) {
    case "home": return <HomeScreen />;
    case "social": return <SocialScreen />;
    case "learn": return <LearnScreen />;
    case "quran": return <QuranScreen />;
    case "live": return <LiveScreen />;
    case "groups": return <GroupsScreen />;
    case "classroom": return <ClassroomScreen />;
    case "library": return <LibraryScreen />;
    case "profile": return <ProfileScreen />;
    case "institution": return <InstitutionScreen />;
    default: return <HomeScreen />;
  }
}

/* routes granted the wide canvas on desktop — where grids, not
   prose, fill the screen. Prose surfaces (home, social) keep the
   720 reading column on purpose. */
const WIDE_ROUTES = new Set(["learn", "library", "quran", "groups", "classroom", "institution", "live"]);

function Root() {
  const { hydrated, onboarded, route, reduceMotion, toast } = useIBAL();

  /* the stillness setting applies itself the moment it flips */
  useEffect(() => {
    document.documentElement.classList.toggle("lumen-still", reduceMotion);
  }, [reduceMotion]);

  /* a guest arrives on a borrowed lamp — say so once, kindly */
  useEffect(() => {
    const onGuest = () => toast("Exploring as Idris Karim — a borrowed lamp; make it yours in Settings", "noor");
    window.addEventListener("ibal:guest", onGuest);
    return () => window.removeEventListener("ibal:guest", onGuest);
  }, [toast]);

  if (!hydrated) return <BootVeil />;
  if (!onboarded)
    return (
      <>
        <Ambient />
        <EntryFlow />
      </>
    );

  const seg = route.split("/");
  const param = seg.length > 2 ? seg[2] : undefined;

  return (
    <>
      <Ambient />
      <Shell />
      <main className="relative z-10 pt-16 lg:pl-[220px]">
        <AnimatePresence mode="popLayout" initial={false}>
          <Screen key={route} wide={WIDE_ROUTES.has(baseRoute(route))}>{renderScreen(route, param)}</Screen>
        </AnimatePresence>
      </main>
      <NoorOverlay />
      <Toaster />
    </>
  );
}

export default function IBALApp() {
  return (
    <IBALProvider>
      <Stillness />
    </IBALProvider>
  );
}

/* the MotionConfig is set from the user's own stillness switch
   ("always") first, and the OS preference ("user") second. */
function Stillness() {
  const { reduceMotion } = useIBAL();
  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
      <Root />
    </MotionConfig>
  );
}
