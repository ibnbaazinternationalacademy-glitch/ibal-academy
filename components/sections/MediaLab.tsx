"use client";

import { useState } from "react";
import { Headphones } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Reveal } from "@/lib/motion";
import { DeviceFrame } from "@/components/lumen/immersive/immersive";
import MiniPlayer from "@/components/app/MiniPlayer";

/* ============================================================
   THE MEDIA LABORATORY — audio that walks with you.
   The frame holds a home with a lesson listening beneath it:
   the mini-player floats above everything, expands into the
   queue, and smart resume remembers where a returning hand
   left off. The components are the production ones.
   ============================================================ */

export default function MediaLab() {
  const [toast, setToast] = useState<string | null>(null);
  const [demoNp, setDemoNp] = useState<{
    track: { id: string; title: string; sub: string };
    initials: string; pos: number; dur: number; playing: boolean;
    queue: { id: string; title: string; sub: string }[];
  }>({
    track: { id: "demo-1", title: "Lesson 11 — Water as a Sign of Life", sub: "Sūrah al-Mulk · course audio" },
    initials: "AH", pos: 482, dur: 982, playing: true,
    queue: [
      { id: "demo-2", title: "Lesson 12 — The Night Sūrah's Oath", sub: "Sūrah al-Mulk · course audio" },
      { id: "demo-3", title: "Tafsīr Circle — al-Burūj", sub: "Replay audio · 46 min" },
    ],
  });

  const say = (t: string) => {
    setToast(t);
    setTimeout(() => setToast((cur) => (cur === t ? null : cur)), 2600);
  };

  return (
    <section className="relative py-28 md:py-40" id="media-lab">
      <div className="mx-auto max-w-[880px] px-6">
        <Reveal>
          <p className="kicker flex items-center gap-2.5">
            <Headphones size={13} color="var(--noor)" /> 15 · THE MEDIA LABORATORY
          </p>
          <h2 className="serif mt-6 max-w-[20ch] text-[2.6rem] leading-[1.1] text-[var(--l-100)] md:text-[3.4rem]">
            Audio that walks with you
          </h2>
          <p className="mt-6 max-w-[58ch] text-[1.02rem] leading-[1.9] text-[var(--l-40)]">
            A lesson does not stop because you left the room. The mini-player —
            a small glass vessel — floats above everything while the words keep
            speaking; one tap expands it into the queue; leaving and returning
            resumes exactly where you stopped. Try it in the frame: pause, walk
            the page, come back.
          </p>
        </Reveal>

        <div className="mt-14">
          <Reveal delay={0.05}>
            <div className="glass grain relative overflow-hidden rounded-[var(--r-lg)] p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p className="mono text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">EXPERIMENT 01 · THE COMPANION MINI-PLAYER</p>
                <p className="mono text-[0.56rem] tracking-[0.2em] text-[var(--ok)]">PROMOTED</p>
              </div>
              <h3 className="serif mt-3 text-[1.4rem] text-[var(--l-100)]">
                Small vessel, whole queue
              </h3>
              <p className="mt-3 max-w-[64ch] text-[0.9rem] leading-[1.8] text-[var(--l-40)]">
                The bar of light fills as it speaks. Tap the vessel to expand:
                seek, pause, and the queue hands you onward when a lesson ends.
                In production it survives navigation and reload — a returning
                hand finds it paused, exactly where it left off.
              </p>

              <div className="mt-8">
                <DeviceFrame
                  label="THE COMPANION MINI-PLAYER · FLOATING ABOVE THE HOME"
                  hint="Tap the vessel to expand the queue. The light fills while it plays; the clock ticks."
                >
                  {() => (
                    <div className="absolute inset-0 flex flex-col justify-end pb-14">
                      {/* a quiet stand-in for the home behind the player */}
                      <div aria-hidden className="absolute inset-0 opacity-40" style={{ background: "radial-gradient(60% 40% at 50% 20%, rgba(239,230,209,0.10), transparent 70%)" }} />
                      <p className="mono absolute inset-x-0 top-6 text-center text-[0.54rem] tracking-[0.2em] text-[var(--l-20)]">THE HOME, LISTENING BENEATH</p>

                      <div className="relative z-10 px-2">
                        <MiniPlayer
                          demo={{
                            np: { ...demoNp, kind: "lesson" },
                            onToggle: () => setDemoNp((n) => ({ ...n, playing: !n.playing })),
                            onSeek: (pos) => setDemoNp((n) => ({ ...n, pos: Math.max(0, Math.min(n.dur, pos)) })),
                            onClose: () => { setDemoNp((n) => ({ ...n, playing: false })); say("In the product this closes the vessel"); },
                            onPlayIndex: (i) => {
                              setDemoNp((n) => {
                                const [next, ...rest] = n.queue.slice(i);
                                return next ? { track: next, initials: next.title.slice(0, 2).toUpperCase(), pos: 0, dur: n.dur, playing: true, queue: rest } : n;
                              });
                              say("The queue hands you onward");
                            },
                            onTick: () => setDemoNp((n) => (n.playing ? { ...n, pos: Math.min(n.dur, n.pos + 1) } : n)),
                          }}
                        />
                      </div>
                    </div>
                  )}
                </DeviceFrame>
              </div>

              <p className="mono mt-6 text-[0.5rem] leading-[1.9] tracking-[0.12em] text-[var(--l-20)]">
                LAB LOG · FLOATING VESSEL, EXPANDED QUEUE, SEEK, SMART RESUME (PERSISTED, RESUMES PAUSED),
                QUEUE HANDS ONWARD AT TRACK END · PROMOTED — LIVE IN THE PRODUCT (LESSON + REPLAY LISTEN
                BUTTONS) · MINI-PLAYER MOUNTED IN THE APP ROOT
              </p>
            </div>
          </Reveal>
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 8, transition: { duration: 0.2 } }}
            className="glass glass--prism fixed bottom-6 left-1/2 z-[92] -translate-x-1/2 rounded-full px-5 py-3"
            role="status"
          >
            <span className="text-[0.8rem] text-[var(--l-80)]">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
