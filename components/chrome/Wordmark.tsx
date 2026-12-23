"use client";

import NoorMark from "@/components/chrome/NoorMark";
import NoorOrb from "@/components/noor/NoorOrb";

/* The IBAL wordmark: the mark, followed by the name.
   The glyph is not decoration — it is the Noor mark, the
   still twin of the living presence. Where the brand must
   hold still (print, tiles, the design canvas) the mark
   speaks; where it may breathe, NoorOrb takes over. */
export default function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-3">
      <NoorMark size={size} />
      <span
        className="font-medium text-[var(--l-100)]"
        style={{ letterSpacing: "0.34em", fontSize: "0.86rem" }}
      >
        IBAL
      </span>
    </span>
  );
}

export { NoorOrb };
