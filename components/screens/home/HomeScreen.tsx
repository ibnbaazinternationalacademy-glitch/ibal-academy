"use client";

import dynamic from "next/dynamic";
import { useIBAL } from "@/lib/store";
import StudentHome from "./StudentHome";

/* the heavy role rooms travel light — the student home paints
   first (the default door), and each role's own room arrives
   on demand: a teacher never ships the owner's dashboard to
   a phone that will not open it. */

const TeacherHome = dynamic(() => import("./TeacherHome"), { ssr: false });
const OwnerHome = dynamic(() => import("./OwnerHome"), { ssr: false });
const StaffHome = dynamic(() => import("./StaffHome"), { ssr: false });
const OpsScreen = dynamic(() => import("@/components/screens/ops/OpsScreen"), { ssr: false });

/* ============================================================
   HOME — one route, six rooms.
   The role decides what "home" means: the learner's morning
   room, the teacher's studio, the owner's institution room,
   the staff desk — or the platform's control room. Same
   address, a different building for every hand.
   ============================================================ */

export default function HomeScreen() {
  const { user } = useIBAL();
  switch (user?.role) {
    case "teacher": return <TeacherHome />;
    case "owner": return <OwnerHome />;
    case "staff": return <StaffHome />;
    case "moderator": return <OpsScreen initialTab="moderation" />;
    case "admin": return <OpsScreen />;
    case "student":
    default: return <StudentHome />;
  }
}
