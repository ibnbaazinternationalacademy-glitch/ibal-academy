"use client";

import { useState } from "react";
import { Home, BookOpen, Users, MessageCircle } from "lucide-react";
import NoorOrb from "@/components/noor/NoorOrb";

/* ============================================================
   BOTTOM DOCK — the handheld shell of IBAL.
   It floats above content on glass; the active item holds a dot of light.
   ============================================================ */

const ITEMS = [
  { icon: Home, label: "Home" },
  { icon: BookOpen, label: "Learn" },
  { icon: Users, label: "Circle" },
  { icon: MessageCircle, label: "Messages" },
];

export default function BottomDock() {
  const [active, setActive] = useState(0);

  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      {/* stage hint of a device edge */}
      <div className="rounded-[36px] border border-[var(--l-06)] bg-[var(--s-void)] px-5 pb-7 pt-16">
        <span className="mono absolute left-1/2 top-6 -translate-x-1/2 whitespace-nowrap text-[0.56rem] tracking-[0.24em] text-[var(--l-20)]">
          THE HANDHELD SHELL
        </span>
        <div className="glass glass--prism flex items-center justify-between rounded-full px-3 py-2.5">
          <button className="relative flex h-11 w-11 items-center justify-center" onClick={() => setActive(0)} aria-label="Home">
            {active === 0 && (
              <span className="absolute -top-1.5 h-1 w-1 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 10px 2px rgba(239,230,209,0.8)" }} />
            )}
            <Home size={17} strokeWidth={1.6} color={active === 0 ? "var(--noor)" : "var(--l-40)"} />
          </button>
          {ITEMS.slice(1).map((it, i) => (
            <button key={it.label} className="relative flex h-11 w-11 items-center justify-center" onClick={() => setActive(i + 1)} aria-label={it.label}>
              {active === i + 1 && (
                <span className="absolute -top-1.5 h-1 w-1 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 10px 2px rgba(239,230,209,0.8)" }} />
              )}
              <it.icon size={17} strokeWidth={1.6} color={active === i + 1 ? "var(--noor)" : "var(--l-40)"} />
            </button>
          ))}
          {/* Noor lives in the dock — always one gesture away */}
          <button className="relative -my-1 ml-1 flex h-12 w-12 items-center justify-center" aria-label="Noor">
            <NoorOrb size={40} state="idle" />
          </button>
        </div>
        <p className="mono mt-5 text-center text-[0.56rem] tracking-[0.2em] text-[var(--l-20)]">
          TAP ANY POINT OF LIGHT
        </p>
      </div>
    </div>
  );
}
