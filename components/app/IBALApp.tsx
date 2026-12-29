"use client";

import { AnimatePresence, MotionConfig } from "framer-motion";
import React, { useEffect } from "react";
import dynamic from "next/dynamic";
import { IBALProvider, useIBAL, baseRoute } from "@/lib/store";
import Ambient from "./Ambient";
import Shell from "./Shell";
import NoorOverlay from "./NoorOverlay";
import NoorWhisper from "@/components/lumen/NoorWhisper";
import MiniPlayer from "@/components/app/MiniPlayer";
import ConnectionVeil from "@/components/app/ConnectionVeil";
import CelebrationHost from "@/components/lumen/CelebrationHost";
import { Screen, Toaster, ConfirmHost } from "./kit";
import { useEdgeSwipeBack } from "@/components/app/gestures";
import { NoorDot } from "@/components/noor/NoorOrb";

import HomeScreen from "@/components/screens/home/HomeScreen";

/* ============================================================
   THE HEAVY ROOMS TRAVEL LIGHT.
   Deep screens (rooms, readers, sūrahs, profiles) arrive on
   their own — the first screen paints before they exist. Each
   falls back to the boot veil: a breathing dot, never a blank.
   ============================================================ */

/* each screen keeps its own prop contract — P carries it through */
const Lazy = <P,>(p: () => Promise<{ default: React.ComponentType<P> }>) =>
  dynamic(p, { ssr: false, loading: () => <ScreenBreath /> });

/* a failed chunk must never blank a route — flaky networks deserve
   a second chance, stated plainly */
class ChunkBoundary extends React.Component<
  { children: React.ReactNode; retryKey: string },
  { failed: boolean; n: number }
> {
  state = { failed: false, n: 0 };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err: unknown) {
    /* the failure is rendered by the fallback card below — but the
       trail is kept for forensics: a swallowed error is an
       undebuggable error, and this card once hid a real crash for
       an entire release behind a designed face */
    try {
      (window as unknown as { __ibalLastScreenError?: string }).__ibalLastScreenError =
        err instanceof Error ? `${err.name}: ${err.message}\n${err.stack ?? ""}` : String(err);
    } catch { /* diagnostics must never be the second crash */ }
  }
  componentDidUpdate(prev: { retryKey: string }) {
    /* a new route is a new chance — one transient failure (a stale
       chunk after a redeploy, a dropped mobile request) may never
       poison every room that follows it */
    if (prev.retryKey !== this.props.retryKey && this.state.failed) {
      this.setState({ failed: false, n: this.state.n + 1 });
    }
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-5 px-8 text-center">
          <NoorDot size={10} />
          <p className="text-[0.9rem] leading-[1.7] text-[var(--l-40)]">
            This room did not arrive — the road here faltered.
          </p>
          <button
            key={this.state.n}
            onClick={() => { this.setState({ failed: false, n: this.state.n + 1 }); }}
            className="mono flex min-h-[44px] items-center justify-center rounded-full border border-[rgba(239,230,209,0.3)] px-6 text-[0.58rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
          >
            TRY AGAIN
          </button>
        </div>
      );
    }
    return <React.Fragment key={this.props.retryKey}>{this.props.children}</React.Fragment>;
  }
}

function ScreenBreath() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="anim-breathe"><NoorDot size={10} /></div>
    </div>
  );
}

/* First paint carries exactly one screen — Home, the room most
   hands land in. The entry flow (new visitors) and every other
   tab arrive on demand, warmed in the idle beats below. */
const EntryFlow = Lazy(() => import("@/components/screens/entry/EntryFlow"));
const SocialScreen = Lazy(() => import("@/components/screens/social/SocialScreen"));
const LearnScreen = Lazy(() => import("@/components/screens/learn/LearnScreen"));
const LiveScreen = Lazy(() => import("@/components/screens/live/LiveScreen"));
const GroupsScreen = Lazy(() => import("@/components/screens/groups/GroupsScreen"));
const ClassroomScreen = Lazy(() => import("@/components/screens/classroom/ClassroomScreen"));
const LibraryScreen = Lazy(() => import("@/components/screens/library/LibraryScreen"));
const QuranScreen = Lazy(() => import("@/components/screens/quran/QuranScreen"));
const ProfileScreen = Lazy(() => import("@/components/screens/profile/ProfileScreen"));
const MessagesTwoPane = Lazy(() => import("@/components/screens/chat/TwoPane"));

const CreatorProfile = Lazy(() => import("@/components/screens/social/CreatorProfile"));
const ReelsScreen = Lazy(() => import("@/components/screens/social/ReelsScreen"));
const CourseDetail = Lazy(() => import("@/components/screens/learn/CourseDetail"));
const LessonScreen = Lazy(() => import("@/components/screens/learn/LessonScreen"));
const QuizScreen = Lazy(() => import("@/components/screens/learn/QuizScreen"));
const VerifyScreen = Lazy(() => import("@/components/screens/learn/VerifyScreen"));
const WaitingRoom = Lazy(() => import("@/components/screens/live/WaitingRoom"));
const LiveClassroom = Lazy(() => import("@/components/screens/live/LiveClassroom"));
const ReplayScreen = Lazy(() => import("@/components/screens/live/ReplayScreen"));
const GroupDetail = Lazy(() => import("@/components/screens/groups/GroupDetail"));
const ReaderScreen = Lazy(() => import("@/components/screens/library/ReaderScreen"));
const SurahScreen = Lazy(() => import("@/components/screens/quran/SurahScreen"));
const SettingsScreen = Lazy(() => import("@/components/screens/profile/SettingsScreen"));
const InstitutionScreen = Lazy(() => import("@/components/screens/institution/InstitutionScreen"));
const ThreadScreen = Lazy(() => import("@/components/screens/chat/ThreadScreen"));
const OpsScreen = Lazy(() => import("@/components/screens/ops/OpsScreen"));
const TerminalScreen = Lazy(() => import("@/components/screens/ops/TerminalScreen"));
const SeminarScreen = Lazy(() => import("@/components/screens/seminar/SeminarScreen"));
const BroadcastScreen = Lazy(() => import("@/components/screens/seminar/BroadcastScreen"));
const ToolsScreen = Lazy(() => import("@/components/screens/tools/ToolsScreen"));
const InviteScreen = Lazy(() => import("@/components/screens/growth/InviteScreen"));
const NoorWorkspace = Lazy(() => import("@/components/screens/noor/NoorWorkspace"));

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
  /* the public broadcast — the seminar's own room, edge to edge */
  if (route === "live/room/seminar") return <BroadcastScreen standalone />;
  if (route === "seminar") return <SeminarScreen />;
  if (route.startsWith("social/profile")) return <CreatorProfile id={param ?? "mk"} />;
  if (route.startsWith("social/reels")) return <ReelsScreen />;
  if (route.startsWith("social/reel")) return <ReelsScreen startId={param} />;
  if (route.startsWith("learn/course")) return <CourseDetail id={param ?? "mulk"} />;
  if (route.startsWith("learn/lesson")) return <LessonScreen id={param ?? "mulk"} />;
  if (route.startsWith("learn/quiz")) return <QuizScreen lessonId={param} />;
  if (route.startsWith("verify")) return <VerifyScreen serial={route.split("/")[1] ?? param} />;
  if (route.startsWith("live/waiting")) return <WaitingRoom id={param} />;
  if (route.startsWith("live/room")) return <LiveClassroom id={param} />;
  if (route.startsWith("live/replay")) return <ReplayScreen />;
  if (route.startsWith("messages/thread")) return <MessagesTwoPane><ThreadScreen id={param} /></MessagesTwoPane>;
  if (route.startsWith("groups/detail")) return <GroupDetail id={param ?? "g1"} />;
  if (route.startsWith("library/reader")) return <ReaderScreen id={param ?? "b2"} />;
  if (route.startsWith("quran/surah")) return <SurahScreen n={Number(param ?? 1)} />;
  if (route.startsWith("profile/settings")) return <SettingsScreen />;
  if (route === "ops") return <OpsScreen />;
  if (route === "terminal") return <TerminalScreen />;
  if (route === "seminar") return <SeminarScreen />;
  if (route === "tools") return <ToolsScreen />;
  if (route === "invite") return <InviteScreen />;
  if (route === "noor") return <NoorWorkspace />;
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
    case "messages": return <MessagesTwoPane />;
    case "institution": return <InstitutionScreen />;
    default: return <HomeScreen />;
  }
}

/* routes granted the wide canvas on desktop — where grids, not
   prose, fill the screen. Prose surfaces (home, social, courses,
   the reader, sūrahs, the waiting room) keep the 720 column on
   purpose. The live room and the replay are canvases — wide. */
const WIDE_ROUTES = new Set([
  "home", "learn", "library", "social", "quran", "groups", "classroom", "institution", "live",
  "learn/course", "live/room", "live/replay", "messages", "messages/thread", "social/reels",
  "profile", "profile/settings", "groups/detail", "ops", "terminal", "tools", "invite", "seminar", "noor",
]);

/* routes that own the whole canvas after the rail — messaging is
   one of them: a conversation fills the room, never floats in a
   centered column (Discord's law, Telegram's law) */
const FULL_ROUTES = new Set(["messages", "messages/thread", "noor"]);

/* the public routes — a guest with a shared link enters the
   seminar and its live room directly: no onboarding gate stands
   between a stranger and the stream */
const isPublicRoute = (r: string) => r === "seminar" || r.startsWith("live/room/seminar");

/* routes that own every pixel — the immersive rooms are
   edge-to-edge (reels, the live room, the thread carry their
   own chrome); the reading rooms keep the measure but not the
   shell — their own headers arrive with safe-area padding */
const SCREEN_PAD: Record<string, string> = {
  "live/room": "px-0 pb-0 pt-0 lg:px-8 lg:py-6",
  "messages/thread": "px-0 pb-0 pt-0",
  "messages": "px-0 pb-0 pt-0",
  "noor": "px-0 pb-0 pt-0",
  "social/reels": "px-0 pb-0 pt-0",
  "library/reader": "px-5 pb-40 pt-[max(18px,env(safe-area-inset-top))] md:px-8 lg:pb-16 lg:pt-8",
  "quran/surah": "px-5 pb-40 pt-[max(18px,env(safe-area-inset-top))] md:px-8 lg:pb-16 lg:pt-8",
  "learn/lesson": "px-5 pb-40 pt-[max(18px,env(safe-area-inset-top))] md:px-8 lg:pb-16 lg:pt-8",
};

/* the six focused experiences — the shell rests while you are
   inside them; the two reading sanctuaries silence even the
   desktop rail, because reading has no sidebar */
const CHROMELESS = ["live/room", "messages/thread", "social/reels", "library/reader", "quran/surah", "learn/lesson"];
const FOCUS = ["library/reader", "quran/surah"];

function Root() {
  const { hydrated, onboarded, route, reduceMotion, textLarge, toast } = useIBAL();
  const { indicator: edgeHint } = useEdgeSwipeBack();

  /* the stillness setting applies itself the moment it flips */
  useEffect(() => {
    document.documentElement.classList.toggle("lumen-still", reduceMotion);
  }, [reduceMotion]);

  /* larger text — chosen at the door, honored everywhere */
  useEffect(() => {
    document.documentElement.style.fontSize = textLarge ? "112.5%" : "";
  }, [textLarge]);

  /* a guest arrives on a borrowed lamp — say so once, kindly */
  useEffect(() => {
    const onGuest = () => toast("Exploring as a guest — a borrowed lamp; make it yours in Settings", "noor");
    window.addEventListener("ibal:guest", onGuest);
    return () => window.removeEventListener("ibal:guest", onGuest);
  }, [toast]);

  /* once the first room is warm, invite the others quietly —
     by the time a hand reaches for them, they are already lit */
  useEffect(() => {
    if (!onboarded || typeof window === "undefined") return;
    /* beats 1–2: the rooms a thumb reaches in seconds —
       the tabs themselves, then the deepest screens */
    const warm = () => {
      import("@/components/screens/social/SocialScreen");
      import("@/components/screens/learn/LearnScreen");
      import("@/components/screens/quran/QuranScreen");
      import("@/components/screens/library/LibraryScreen");
      import("@/components/screens/live/LiveScreen");
      import("@/components/screens/groups/GroupsScreen");
      import("@/components/screens/classroom/ClassroomScreen");
      import("@/components/screens/profile/ProfileScreen");
      import("@/components/screens/chat/TwoPane");
      import("@/components/screens/social/ReelsScreen");
      import("@/components/screens/live/WaitingRoom");
      import("@/components/screens/library/ReaderScreen");
      import("@/components/screens/quran/SurahScreen");
    };
    const later = () => {
      import("@/components/screens/live/LiveClassroom");
      import("@/components/screens/live/ReplayScreen");
      import("@/components/screens/social/CreatorProfile");
      import("@/components/screens/learn/CourseDetail");
      import("@/components/screens/learn/LessonScreen");
      import("@/components/screens/learn/QuizScreen");
      import("@/components/screens/groups/GroupDetail");
      import("@/components/screens/profile/SettingsScreen");
      import("@/components/screens/institution/InstitutionScreen");
      import("@/components/screens/chat/ThreadScreen");
      import("@/components/screens/tools/ToolsScreen");
      import("@/components/screens/growth/InviteScreen");
      import("@/components/screens/ops/OpsScreen");
    };
    const idle = (fn: () => void) => {
      if ("requestIdleCallback" in window) (window as Window & { requestIdleCallback: (cb: () => void) => number }).requestIdleCallback(fn);
      else setTimeout(fn, 1600);
    };
    idle(warm);
    const t = setTimeout(later, 3200);
    return () => clearTimeout(t);
  }, [onboarded]);

  if (!hydrated) return <BootVeil />;

  /* the door a stranger walks in from — the seminar is public;
   a guest arrives straight into the room the link names */
  const publicGuest = !onboarded && isPublicRoute(route);
  if (!onboarded && !publicGuest)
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
      {publicGuest ? null : <Shell />}
      <main
        className={`relative z-10 transition-[padding] duration-[420ms] ${
          publicGuest
            ? "pt-0"
            : CHROMELESS.some((c) => route.startsWith(c))
              ? "pt-0"
              : "pt-[max(20px,env(safe-area-inset-top))] lg:pt-14"
        } ${publicGuest || FOCUS.some((c) => route.startsWith(c)) ? "" : "lg:pl-[var(--rail-w,220px)]"}`}
        style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <ChunkBoundary retryKey={route}>
            <Screen key={route} wide={WIDE_ROUTES.has(baseRoute(route))} full={FULL_ROUTES.has(baseRoute(route))} pad={SCREEN_PAD[baseRoute(route)]}>{renderScreen(route, param)}</Screen>
          </ChunkBoundary>
        </AnimatePresence>
      </main>
      <NoorOverlay />
      <NoorWhisper />
      <Toaster />
      <ConfirmHost />
      <MiniPlayer />
      <ConnectionVeil />
      <CelebrationHost />
      {edgeHint}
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
