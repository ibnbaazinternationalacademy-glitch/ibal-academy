"use client";

import { useEffect, useRef } from "react";
import { SquarePen } from "lucide-react";
import { useIBAL } from "@/lib/store";
import { CONVERSATIONS } from "@/lib/data";
import { ChatList } from "@/components/lumen/chat/chat";
import { NoorDot } from "@/components/noor/NoorOrb";

/* ============================================================
   TWO PANES — messaging finally behaves like messaging.
   On a phone: the list is the screen; a thread takes over.
   On a desk: the list holds the left rail and the thread
   opens beside it — a conversation never erases the roster.
   A desk never arrives into silence: the first conversation
   is already lit (once — backing out to the roster is a
   choice the desk honors).
   ============================================================ */

export default function MessagesTwoPane({ children }: { children?: React.ReactNode }) {
  const { go, route, toast, serverConvs } = useIBAL();
  const inThread = route.startsWith("messages/thread");
  const autoOpened = useRef(false);

  /* the desk opens into a conversation — Telegram's law, not an
     empty pane. One beat of quiet, then the first room lights.
     The flag is claimed inside the timer, so a remount re-arms
     instead of swallowing the beat. */
  useEffect(() => {
    if (inThread || autoOpened.current) return;
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    const t = setTimeout(() => {
      autoOpened.current = true;
      /* only a real room lights itself — the server's own row,
         never a seeded one (there are none) */
      const first = serverConvs[0] ?? CONVERSATIONS[0];
      if (first) go(`messages/thread/${first.id}`);
    }, 420);
    return () => clearTimeout(t);
  }, [inThread, go, serverConvs]);

  const focusSearch = () => {
    const el = document.getElementById("convo-search") as HTMLInputElement | null;
    if (el) { el.focus(); el.scrollIntoView({ block: "center", behavior: "smooth" }); }
    else toast("Choose someone below — every word begins with salam", "noor");
  };

  /* expose the search field id for the compose pen */
  useEffect(() => {
    const el = document.getElementById("convo-search");
    if (el) el.setAttribute("data-compose-target", "1");
  }, [inThread]);

  return (
    <div className={`relative flex ${inThread ? "h-[100dvh]" : "h-[calc(100dvh-20px)] lg:h-[calc(100dvh-56px)]"} w-full flex-col lg:flex-row`}>
      {/* ---- the roster ---- */}
      <div
        className={`min-h-0 lg:w-[340px] lg:shrink-0 lg:overflow-y-auto xl:w-[380px] ${inThread ? "hidden lg:block" : "flex flex-1 flex-col"} ${inThread ? "" : ""}`}
        style={inThread ? { borderRight: "1px solid var(--l-06)" } : undefined}
      >
        <div className="px-5 pt-3 lg:px-5 lg:pt-5">
          {!inThread && (
            <h1 className="serif mb-4 text-[length:var(--t-h2)] text-[var(--l-100)]">Messages</h1>
          )}
          {inThread && (
            <p className="kicker mb-3 !text-[0.54rem]">CONVERSATIONS</p>
          )}
        </div>
        <div className={`flex min-h-0 flex-1 flex-col ${inThread ? "lg:px-4 lg:pb-6" : "pb-28 lg:pb-6"}`}>
          <ChatList
            onOpen={(id) => go(`messages/thread/${id}`)}
          />
        </div>
      </div>

      {/* ---- the conversation (or its invitation, desktop only) ---- */}
      <div className={`flex min-h-0 min-w-0 flex-1 flex-col ${children ? "" : "max-lg:hidden"}`}>
        {children ?? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center" style={{ borderLeft: "1px solid var(--l-06)" }}>
            <div className="anim-breathe"><NoorDot size={12} /></div>
            <p className="serif text-[1.2rem] text-[var(--l-60)]">Words gather here.</p>
            <p className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">CHOOSE A CONVERSATION FROM THE LEFT</p>
          </div>
        )}
      </div>

      {/* ---- the compose pen — one honest way to begin ---- */}
      {!inThread && (
        <button
          onClick={focusSearch}
          aria-label="New conversation"
          className="absolute right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full text-black transition-transform duration-300 hover:scale-105 active:scale-95 lg:hidden"
          style={{
            background: "var(--l-100)",
            bottom: "calc(max(104px, env(safe-area-inset-bottom) + 88px))",
            boxShadow: "0 18px 44px -10px rgba(0,0,0,0.9), 0 0 34px -6px rgba(239,230,209,0.5)",
          }}
        >
          <SquarePen size={19} />
        </button>
      )}
    </div>
  );
}
