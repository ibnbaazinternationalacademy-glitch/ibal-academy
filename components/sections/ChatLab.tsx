"use client";

import { useState } from "react";
import { MessagesSquare, MessageSquareDot } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Reveal } from "@/lib/motion";
import { CONVERSATIONS, LAB_CONVO } from "@/lib/data";
import { DeviceFrame } from "@/components/lumen/immersive/immersive";
import { ChatList, ChatThread } from "@/components/lumen/chat/chat";

/* ============================================================
   THE CHAT LABORATORY — conversations held in light.
   The list and the thread are the production components:
   the frame walks from the list into any conversation, and
   the desktop experiment shows the two-pane workbench.
   ============================================================ */

function LabToast({ toast }: { toast: string | null }) {
  return (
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
  );
}

export default function ChatLab() {
  const [toast, setToast] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const say = (t: string) => {
    setToast(t);
    setTimeout(() => setToast((cur) => (cur === t ? null : cur)), 3000);
  };

  const convo = CONVERSATIONS.find((c) => c.id === openId) ?? LAB_CONVO;

  return (
    <section className="relative py-28 md:py-40" id="chat-lab">
      <div className="mx-auto max-w-[880px] px-6">
        <Reveal>
          <p className="kicker flex items-center gap-2.5">
            <MessagesSquare size={13} color="var(--noor)" /> 13 · THE CHAT LABORATORY
          </p>
          <h2 className="serif mt-6 max-w-[20ch] text-[2.6rem] leading-[1.1] text-[var(--l-100)] md:text-[3.4rem]">
            Conversations, held in light
          </h2>
          <p className="mt-6 max-w-[58ch] text-[1.02rem] leading-[1.9] text-[var(--l-40)]">
            Messaging is where a platform becomes a daily companion — so it is
            held to the same law as everything here. Five kinds of room: direct,
            groups, classrooms, institutions, and the live room&apos;s own passing
            speech. Voice notes with Noor&apos;s transcript, word-tiles instead of
            sticker packs, receipts that tell the truth, and words that stay yours.
          </p>
        </Reveal>

        <div className="mt-14 flex flex-col gap-6">
          {/* 01 · the whole system in the frame */}
          <Reveal delay={0.05}>
            <div className="glass grain relative overflow-hidden rounded-[var(--r-lg)] p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p className="mono text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">EXPERIMENT 01 · THE WHOLE SYSTEM</p>
                <p className="mono text-[0.56rem] tracking-[0.2em] text-[var(--ok)]">PROMOTED</p>
              </div>
              <h3 className="serif mt-3 text-[1.4rem] text-[var(--l-100)]">
                From the list into any room
              </h3>
              <p className="mt-3 max-w-[64ch] text-[0.9rem] leading-[1.8] text-[var(--l-40)]">
                Search, filter by the five kinds, archive, mute. Open a thread:
                voice notes carry waveforms and transcripts; double-tap any message
                (or its smile) for words, reply, forward, pin and copy; type “@”
                to call a name; the paperclip sends images and documents; the mic
                records and Noor transcribes. Try the live room — its words pass.
              </p>
              <div className="mt-8">
                <DeviceFrame
                  label="THE MESSAGING SYSTEM · LIST → THREAD"
                  hint="Open Maryam Khalil for voice, documents and receipts; Morphology Circle for reactions; the live room for passing words."
                >
                  {() => (
                    <div className="absolute inset-0 flex flex-col px-5 pb-6 pt-12">
                      <AnimatePresence mode="wait" initial={false}>
                        {convo ? (
                          <motion.div
                            key={`thread-${convo.id}`}
                            initial={{ opacity: 0, x: 24 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                            className="flex min-h-0 flex-1 flex-col"
                          >
                            <ChatThread
                              convoId={convo.id}
                              onBack={() => setOpenId(null)}
                              onToast={(t) => say(t)}
                            />
                          </motion.div>
                        ) : (
                          <motion.div
                            key="list"
                            initial={{ opacity: 0, x: -18 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 16 }}
                            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                            className="flex min-h-0 flex-1 flex-col"
                          >
                            <p className="kicker mb-4 !text-[0.58rem]">MESSAGES</p>
                            <ChatList onOpen={(id) => setOpenId(id)} onToast={(t) => say(t)} />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </DeviceFrame>

                <p className="mono mt-6 text-[0.5rem] leading-[1.9] tracking-[0.12em] text-[var(--l-20)]">
                  LAB LOG · 5 ROOM KINDS · VOICE + TRANSCRIPT · WORD-TILE STICKERS · EMOJI · IMAGE/DOC ·
                  REPLY/FORWARD/PIN/COPY · FOUR WORDS · RECEIPTS · TYPING · PRESENCE · SEARCH IN THREAD ·
                  MUTE/ARCHIVE · @ MENTIONS · PROMOTED — LIVE AT #/MESSAGES (TOP BAR + RAIL)
                </p>
              </div>
            </div>
          </Reveal>

          {/* 02 · the desktop workbench */}
          <Reveal delay={0.05}>
            <div className="glass grain relative overflow-hidden rounded-[var(--r-lg)] p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p className="mono text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">EXPERIMENT 02 · THE DESKTOP WORKBENCH</p>
                <p className="mono text-[0.56rem] tracking-[0.2em] text-[var(--ok)]">PROMOTED</p>
              </div>
              <h3 className="serif mt-3 text-[1.4rem] text-[var(--l-100)]">
                Two panes, one breath
              </h3>
              <p className="mt-3 max-w-[64ch] text-[0.9rem] leading-[1.8] text-[var(--l-40)]">
                On a desk, the list never leaves — it narrows and yields; the
                conversation keeps the light. Selecting a conversation slides the
                thread in with Lumen motion, and the archive stays one quiet toggle away.
              </p>
              <div className="mt-8 overflow-hidden rounded-[var(--r-lg)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                <div className="grid h-[560px] grid-cols-[300px_1fr]">
                  <div className="flex min-h-0 flex-col border-r border-[var(--l-06)] bg-[var(--s-1)] px-4 py-5">
                    <p className="kicker mb-4 !text-[0.58rem]">MESSAGES</p>
                    <ChatList onOpen={(id) => setOpenId(id)} onToast={(t) => say(t)} />
                  </div>
                  <div className="flex min-h-0 flex-col bg-[var(--s-void)] px-6 py-5">
                    {convo ? (
                      <ChatThread key={convo.id} convoId={convo.id} onToast={(t) => say(t)} />
                    ) : (
                      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
                        <MessageSquareDot size={22} color="var(--l-20)" />
                        <p className="mono max-w-[36ch] text-[0.58rem] leading-[2] tracking-[0.16em] text-[var(--l-20)]">
                          CHOOSE A CONVERSATION —<br />ITS ROOM OPENS HERE, QUIETLY
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
          {/* 03 · the laboratory bench — every kind of speech */}
          <Reveal delay={0.05}>
            <div className="glass grain relative overflow-hidden rounded-[var(--r-lg)] p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p className="mono text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">EXPERIMENT 03 · THE LABORATORY BENCH</p>
                <p className="mono text-[0.56rem] tracking-[0.2em] text-[var(--ok)]">PROMOTED</p>
              </div>
              <h3 className="serif mt-3 text-[1.4rem] text-[var(--l-100)]">
                Every kind of speech, on one bench
              </h3>
              <p className="mt-3 max-w-[64ch] text-[0.9rem] leading-[1.8] text-[var(--l-40)]">
                Rich speech joined the system through this room first. Polls gather
                the circle&apos;s voice; quizzes teach in place with Noor&apos;s explanation;
                clips open as stages; voice notes seek, bend time and keep highlights;
                and celebrations are light answers to real progress — never noise.
                Vote, answer, seek, keep: every body is live here exactly as shipped.
              </p>
              <div className="mt-8">
                <DeviceFrame
                  label="THE BENCH · EVERY MESSAGE KIND, LIVE"
                  hint="Vote the poll, answer the quiz, play and seek the voice note, change its speed, keep a highlight."
                >
                  {() => (
                    <div className="absolute inset-0 flex flex-col px-5 pb-6 pt-12">
                      <ChatThread
                        convoId="c-lab"
                        override={LAB_CONVO}
                        onBack={() => setOpenId(null)}
                        onToast={(t) => say(t)}
                      />
                    </div>
                  )}
                </DeviceFrame>
                <p className="mono mt-6 text-[0.5rem] leading-[1.9] tracking-[0.12em] text-[var(--l-20)]">
                  LAB LOG · POLL (VOTE + TALLY) · QUIZ (ANSWER + NOOR&apos;S WHY + REVISION) · NOOR SUMMARY (KEEP + ASK) ·
                  CLIP STAGE · VOICE (SEEK · 1×/1.5×/2× · HIGHLIGHT · SUMMARY) · CELEBRATION PILL (5 ICONS) ·
                  DAY SEAMS · SOLID MESSAGE SURFACES (READABILITY LAW) · COMPOSERS FOR POLL + QUIZ · PROMOTED — LIVE AT #/MESSAGES
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      <LabToast toast={toast} />
    </section>
  );
}
