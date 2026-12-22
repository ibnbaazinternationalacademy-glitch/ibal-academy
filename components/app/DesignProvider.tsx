"use client";

import { IBALProvider } from "@/lib/store";

/* ============================================================
   DESIGN PAGE PROVIDER MOUNT
   The Design Lab previews real product components — the chat
   bubbles, the broadcast desk, the reels — and those components
   speak to the platform's context. During static prerender the
   page runs outside the app's provider, so the specification
   mounts its own. It is the same provider the product uses:
   the specification must live by the law it publishes.
   ============================================================ */

export default function DesignProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return <IBALProvider>{children}</IBALProvider>;
}
