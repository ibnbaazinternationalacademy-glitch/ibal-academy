"use client";

import { useIBAL, type Role } from "@/lib/store";
import { PORTALS } from "@/lib/roles";
import { SectionTitle } from "@/components/app/kit";
import {
  MorningLight, ContinueLearning, LiveHouse, QuranDoor, SavedShelf, CommunityPulse,
  Announcements, NotifDigest, TeacherDesk, OpsBrief, WeekAhead, DiscoverShelf, LibraryShelf,
  NoorDoor, RoomsGrid,
} from "./modules";
import { SearchBar } from "@/components/app/kit";

/* ============================================================
   HOME — the central command centre, composed per role.
   Not six hardcoded rooms: ONE composition law. A module is
   a section with one job; the role decides which modules
   stand and in what order. A guest's home is a discovery
   surface; a teacher's is a teaching desk; an administrator's
   is the house's brief. Every module reads the server's own
   truth — nothing renders that the role cannot exercise.
   ============================================================ */

/* the module manifest — role → ordered section list. The order IS
   the information architecture: the eye's first stop is the role's
   first duty, never a generic hero. */
const COMPOSITION: Record<Role | "guest", ("morning" | "continue" | "live" | "quran" | "saved" | "circle" | "board" | "notifs" | "desk" | "ops" | "week" | "discover" | "library" | "noor" | "rooms")[]> = {
  student: ["morning", "continue", "live", "week", "quran", "discover", "saved", "circle", "board", "notifs", "library", "noor", "rooms"],
  /* the teacher's home is their desk first, their audience second.
     Scholar and creator emphases arrive with the roles themselves (Phase 13):
     until the platform grants them, the teacher composition is their voice. */
  teacher: ["morning", "desk", "live", "week", "continue", "circle", "board", "notifs", "noor", "rooms"],
  /* moderators see their responsibilities, not a learner's shelf */
  moderator: ["morning", "ops", "notifs", "week", "circle", "noor", "rooms"],
  /* administrators see the house */
  admin: ["morning", "ops", "desk", "notifs", "live", "week", "noor", "rooms"],
  owner: ["morning", "ops", "desk", "notifs", "live", "week", "noor", "rooms"],
  /* staff mirror the operations view */
  staff: ["morning", "ops", "notifs", "week", "circle", "noor", "rooms"],
  /* the guest's home is a discovery surface — meet the house first */
  guest: ["morning", "discover", "library", "live", "quran", "circle", "week", "noor", "rooms"],
};

/* the compact morning header actions (mobile row lives in Shell) —
   the search pill opens the global search wherever home renders */
export default function HomeScreen() {
  const { user, searchOpen } = useIBAL();
  /* a guest who completed onboarding without an account walks the
     guest composition — discovery first, learning second */
  const roleKey = user?.guest ? "guest" : ((user?.role as Role) ?? "guest");
  const sections = COMPOSITION[roleKey] ?? COMPOSITION.student;

  const render = (id: (typeof sections)[number]) => {
    switch (id) {
      case "morning": return <MorningLight key="morning" />;
      case "continue": return <ContinueLearning key="continue" />;
      case "live": return <LiveHouse key="live" />;
      case "quran": return <QuranDoor key="quran" />;
      case "saved": return <SavedShelf key="saved" />;
      case "circle": return <CommunityPulse key="circle" />;
      case "board": return <Announcements key="board" />;
      case "notifs": return <NotifDigest key="notifs" />;
      case "desk": return <TeacherDesk key="desk" />;
      case "ops": return <OpsBrief key="ops" />;
      case "week": return <WeekAhead key="week" />;
      case "discover": return <DiscoverShelf key="discover" />;
      case "library": return <LibraryShelf key="library" />;
      case "noor": return <NoorDoor key="noor" />;
      case "rooms":
        return (
          <section key="rooms">
            <SectionTitle kicker="THE WHOLE OF IBAL" title="Rooms of the house" />
            <RoomsGrid portals={PORTALS[roleKey === "guest" ? "student" : roleKey] ?? PORTALS.student} />
          </section>
        );
      default: return null;
    }
  };

  /* desktop: the long column stays centered; modules that benefit
     from a rail (notifs, noor) could move aside later — the composition
     law keeps every module in one honest column for now */
  return (
    <div className="flex flex-col gap-10">
      {!searchOpen && (
        <div className="lg:hidden">
          <SearchBar placeholder="Search courses, surahs, people…" />
        </div>
      )}
      {sections.map((id) => render(id))}
    </div>
  );
}
