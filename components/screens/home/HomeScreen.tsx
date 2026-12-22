"use client";

import { useIBAL } from "@/lib/store";
import StudentHome from "./StudentHome";
import TeacherHome from "./TeacherHome";
import OwnerHome from "./OwnerHome";
import StaffHome from "./StaffHome";
import OpsScreen from "@/components/screens/ops/OpsScreen";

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
