"use client";

import NoorOrb, { NoorDot } from "@/components/noor/NoorOrb";

/* The IBAL wordmark: the presence itself, followed by the name.
   The dot is not decoration — it is Noor, rendered at rest. */
export default function Wordmark({ size = 12 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-3">
      <NoorDot size={size} />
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
