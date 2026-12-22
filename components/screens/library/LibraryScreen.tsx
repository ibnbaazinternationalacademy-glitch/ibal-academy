"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, FileText, Headphones } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { LIBRARY } from "@/lib/data";
import { Chip } from "@/components/ui/controls";
import { CoverArt, EmptyState, LightBar, SearchBar, SectionTitle } from "@/components/app/kit";

/* ============================================================
   LIBRARY — books, research, PDFs, articles, audio.
   Every item rests on glass; progress is a thread of light.
   ============================================================ */

const KINDS = ["All", "Book", "Research", "Article", "PDF", "Audio"];

const PLURAL: Record<string, string> = { All: "Everything", Book: "Books", Research: "Papers", Article: "Articles", PDF: "PDFs", Audio: "Audio" };

export default function LibraryScreen() {
  const { go, saved, toggleSave } = useIBAL();
  const [kind, setKind] = useState("All");

  const items = kind === "All" ? LIBRARY : LIBRARY.filter((l) => l.kind === kind);
  const reading = LIBRARY.filter((l) => l.progress);

  return (
    <div className="flex flex-col gap-11 pt-2">
      <div>
        <span className="kicker">THE QUIET SHELVES</span>
        <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">Library</h1>
      </div>

      <SearchBar placeholder="Search books, papers, articles, audio…" />

      {/* reading now */}
      {reading.length > 0 && (
        <section>
          <SectionTitle kicker="LEFT MID-SENTENCE" title="Reading now" />
          <div className="flex flex-col gap-3.5">
            {reading.map((l) => (
              <motion.button
                key={l.id}
                whileHover={{ y: -2 }}
                transition={{ duration: DUR.swift, ease: EASE.glide }}
                onClick={() => go(`library/reader/${l.id}`)}
                className="glass grain flex items-center gap-5 rounded-[var(--r-md)] p-4.5 text-left"
              >
                <CoverArt seed={l.seed} className="h-16 w-24 shrink-0 rounded-[var(--r-sm)]" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[0.94rem] font-medium leading-snug text-[var(--l-100)]">{l.title}</p>
                  <p className="mono mt-1 text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">{l.author.toUpperCase()} · {l.meta.toUpperCase()}</p>
                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="min-w-0 flex-1"><LightBar value={l.progress!} /></div>
                    <span className="serif italic shrink-0 text-[1.05rem] text-[var(--noor-deep)]">{l.progress}%</span>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </section>
      )}

      {/* kinds */}
      <section>
        <SectionTitle kicker="EVERY FORM OF LIGHT" title="The collection" />
        <div className="flex flex-wrap gap-2.5">
          {KINDS.map((k) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              className={`rounded-full border px-5 py-2.5 text-[0.82rem] transition-all duration-300 ${kind === k ? "border-[rgba(239,230,209,0.45)] bg-[rgba(239,230,209,0.10)] text-[var(--noor)] shadow-[0_0_26px_-8px_rgba(239,230,209,0.5)]" : "border-[var(--l-10)] text-[var(--l-60)] hover:border-[var(--l-20)] hover:text-[var(--l-100)]"}`}
            >
              {PLURAL[k] ?? k}
            </button>
          ))}
        </div>

        {items.length === 0 ? (
          <EmptyState title="This shelf waits" hint="Nothing of this kind yet — the shelves grow each month." />
        ) : (
          <div className="mt-7 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((l, i) => {
              const Icon = l.kind === "Audio" ? Headphones : l.kind === "PDF" || l.kind === "Research" ? FileText : BookOpen;
              const isSaved = !!saved[l.id];
              return (
                <motion.div
                  key={l.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04, duration: DUR.glide, ease: EASE.rise }}
                >
                  <div className="glass grain group relative w-full rounded-[var(--r-md)] p-5 transition-colors hover:bg-[rgba(255,255,255,0.045)]">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => go(`library/reader/${l.id}`)}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(`library/reader/${l.id}`); } }}
                      className="focus-visible:outline-none"
                    >
                      <div className="flex items-center justify-between">
                        <span className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full">
                          <Icon size={15} color="var(--noor)" />
                        </span>
                        <Chip>{l.kind.toUpperCase()}</Chip>
                      </div>
                      <h3 className="serif mt-4 line-clamp-2 text-[1.1rem] leading-snug text-[var(--l-100)]">{l.title}</h3>
                      <p className="mono mt-2 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{l.author.toUpperCase()} · {l.meta.toUpperCase()}</p>
                      <p className="mono mt-4 text-[0.58rem] tracking-[0.14em] text-[var(--noor)]">{l.progress ? "CONTINUE →" : "OPEN →"}</p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleSave(l.id, l.title); }}
                      aria-pressed={isSaved}
                      aria-label={isSaved ? "Remove from saved" : "Save to shelf"}
                      className={`mono absolute right-5 top-5 z-10 flex min-h-[40px] items-center rounded-full border px-3.5 text-[0.54rem] tracking-[0.14em] transition-all duration-300 ${isSaved ? "border-[rgba(239,230,209,0.4)] text-[var(--noor)] glow-warm" : "border-[var(--l-10)] text-[var(--l-40)] hover:text-[var(--l-100)]"}`}
                    >
                      {isSaved ? "SAVED" : "SAVE"}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
