"use client";

import { useEffect, useState } from "react";
import Celebration, { type CelebrationAction } from "./Celebration";
import { ShareCardSheet } from "./ShareCard";
import { onCelebration, type CelebrationSpec, type ShareSpec } from "@/lib/celebrate";

/* ============================================================
   THE CELEBRATION HOST — one mount at the app root. Listens
   for moments worth keeping, shows them one at a time, and
   when the moment carries a share, the celebration completes
   itself and hands the moment to the card — one overlay at a
   time, never two fighting for the light.
   ============================================================ */

export default function CelebrationHost() {
  const [queue, setQueue] = useState<CelebrationSpec[]>([]);
  const [pendingShare, setPendingShare] = useState<ShareSpec | null>(null);
  const current = queue[0] ?? null;

  useEffect(
    () => onCelebration((spec) => setQueue((q) => [...q, spec])),
    [],
  );

  const close = () => {
    setQueue((q) => q.slice(1));
  };

  /* the moment's own next steps keep their place; the share hands
     itself to the card; every choice ends the moment */
  const own = current?.actions ?? [];
  const actions: CelebrationAction[] = current?.share
    ? [
        ...own.map((a) => ({ label: a.label, primary: a.primary, onClick: () => { a.onClick(); close(); } })),
        { label: "Share this light", onClick: () => { setPendingShare(current.share ?? null); close(); }, primary: own.length === 0 },
      ]
    : own.length > 0
      ? own.map((a) => ({ label: a.label, primary: a.primary, onClick: () => { a.onClick(); close(); } }))
      : [{ label: "Keep going", onClick: close, primary: true }];

  return (
    <>
      <Celebration
        open={!!current && !pendingShare}
        onClose={close}
        eyebrow={current?.eyebrow ?? ""}
        title={current?.title ?? ""}
        lines={current?.lines}
        actions={actions}
      />
      <ShareCardSheet open={!!pendingShare} onClose={() => setPendingShare(null)} spec={pendingShare} />
    </>
  );
}
