"use client";

import { useEffect } from "react";

/* ============================================================
   THE PUBLIC SEMINAR URL — /seminar.

   The platform lives on a hash router, but a shareable link
   must be a real path: anyone handing this URL onward lands
   straight in the seminar page, guest or account, no onboarding
   gate. This page's whole duty is to carry the hand from the
   path to the room in one breath, then step aside.

   The link's riders (?s=<stream id>&ref=<the giver's id>) cross
   with the hand: the redirect carries them into the hash, where
   the app's boot stashes them once and greets the guest by the
   truth of how they arrived.
   ============================================================ */

export default function SeminarPathPage() {
  useEffect(() => {
    window.location.replace(`/#/seminar${window.location.search}`);
  }, []);
  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#050507",
      }}
    >
      <div
        aria-hidden
        style={{
          width: 10,
          height: 10,
          borderRadius: 999,
          background: "rgba(239,230,209,0.85)",
          boxShadow: "0 0 18px rgba(239,230,209,0.7)",
          animation: "ibal-breathe 2.4s ease-in-out infinite",
        }}
      />
      <style>{`@keyframes ibal-breathe{0%,100%{opacity:.45;transform:scale(.86)}50%{opacity:1;transform:scale(1)}}`}</style>
    </main>
  );
}
