"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, FileText, Headphones } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { LIBRARY } from "@/lib/data";
import { useState as useReactState } from "react";
import { Chip } from "@/components/ui/controls";
import { CoverArt, EmptyState, SearchBar, SectionTitle } from "@/components/app/kit";

/* ============================================================
   LIBRARY — books, research, PDFs, articles, audio.
   Every item rests on glass; the shelves are the platform's
   own catalog, described only by what each work is.
   ============================================================ */

const KINDS = ["All", "Book", "Research", "Article", "PDF", "Audio"];

const PLURAL: Record<string, string> = { All: "Everything", Book: "Books", Research: "Papers", Article: "Articles", PDF: "PDFs", Audio: "Audio" };

export default function LibraryScreen() {
  const { go, saved, toggleSave, library, cloudSaved, setSavedOn, user, publishLibraryItem, toast } = useIBAL();
  const [kind, setKind] = useState("All");
  const [sheetOpen, setSheetOpen] = useReactState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftKind, setDraftKind] = useState<"book" | "research" | "article" | "pdf" | "audio">("pdf");
  const [draftDesc, setDraftDesc] = useState("");
  const [draftFile, setDraftFile] = useState<File | null>(null);
  const [busy, setBusy] = useReactState(false);
  const canPublish = user?.role === "teacher" || user?.role === "admin" || user?.role === "owner";

  /* the shelves are the server's own truth */
  const items = kind === "All" ? library : library.filter((l) => l.kind === kind);

  const publish = async () => {
    if (!draftTitle.trim()) { toast("The work needs a title", "ok"); return; }
    setBusy(true);
    try {
      let filePath: string | undefined;
      if (draftFile) {
        const { uploadFile } = await import("@/lib/storage");
        const r = await uploadFile("library-documents", `${Date.now()}-${draftFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`, draftFile);
        if (!r.ok) { toast(r.error, "live"); setBusy(false); return; }
        filePath = r.path;
      }
      const ok = await publishLibraryItem({ title: draftTitle.trim(), kind: draftKind, desc: draftDesc.trim(), filePath });
      if (ok) {
        setSheetOpen(false); setDraftTitle(""); setDraftDesc(""); setDraftFile(null);
      }
    } finally {
      setBusy(false);
    }
  };

  const openSaved = (id: string, title: string) => {
    toggleSave(id, title);
    void setSavedOn("library_item", id, !saved[id] && !cloudSaved[`library_item:${id}`]);
  };

  return (
    <div className="flex flex-col gap-11 pt-2">
      <div>
        <span className="kicker">THE QUIET SHELVES</span>
        <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">Library</h1>
      </div>

      <SearchBar placeholder="Search books, papers, articles, audio…" />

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
          <EmptyState title="The shelf waits for its first book" hint="The library holds what real teachers and real hands place on it — nothing is seeded to fill the silence." />
        ) : (
          <div className="mt-7 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((l, i) => {
              const Icon = l.kind === "Audio" ? Headphones : l.kind === "PDF" || l.kind === "Research" ? FileText : BookOpen;
              const isSaved = !!saved[l.id] || !!cloudSaved[`library_item:${l.id}`];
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
                      <p className="mono mt-4 text-[0.58rem] tracking-[0.14em] text-[var(--noor)]">OPEN →</p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); openSaved(l.id, l.title); }}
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

      {/* the teacher's own door — real works, really placed */}
      {canPublish && (
        <section>
          <button
            onClick={() => setSheetOpen(true)}
            className="glass glass--veil flex min-h-[56px] w-full items-center gap-4 rounded-full px-6 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.05)]"
            style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.16)" }}
          >
            <span className="mono text-[0.6rem] tracking-[0.16em] text-[var(--noor)]">PLACE A WORK ON THE SHELF</span>
            <span className="flex-1 text-[0.8rem] text-[var(--l-40)]">Books, papers, articles, audio — the shelf follows the file you carry</span>
          </button>
        </section>
      )}

      {sheetOpen && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center" onClick={() => setSheetOpen(false)} role="dialog" aria-modal="true" aria-label="Place a work on the shelf">
          <div className="glass w-full max-w-[520px] rounded-t-[var(--r-lg)] p-6 sm:rounded-[var(--r-lg)]" onClick={(e) => e.stopPropagation()} style={{ background: "rgba(10,10,12,0.97)" }}>
            <p className="kicker">THE READING ROOM</p>
            <h3 className="serif mt-2 text-[1.25rem] text-[var(--l-100)]">Place a work on the shelf</h3>
            <div className="mt-5 flex flex-col gap-4">
              <label className="flex flex-col gap-2">
                <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">TITLE</span>
                <input value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} placeholder="The work's own name" className="glass glass--veil rounded-[var(--r-sm)] px-4 py-3 text-[0.9rem] text-[var(--l-100)] outline-none" />
              </label>
              <div className="flex flex-wrap gap-2">
                {(["book", "research", "article", "pdf", "audio"] as const).map((k) => (
                  <button key={k} onClick={() => setDraftKind(k)} className={`rounded-full border px-4 py-2 text-[0.78rem] transition-all ${draftKind === k ? "border-[rgba(239,230,209,0.45)] text-[var(--noor)]" : "border-[var(--l-10)] text-[var(--l-60)]"}`}>{k.toUpperCase()}</button>
                ))}
              </div>
              <label className="flex flex-col gap-2">
                <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">WHAT IT IS</span>
                <textarea value={draftDesc} onChange={(e) => setDraftDesc(e.target.value)} rows={3} placeholder="A line of honest description" className="glass glass--veil resize-none rounded-[var(--r-sm)] px-4 py-3 text-[0.9rem] text-[var(--l-100)] outline-none" />
              </label>
              <label className="flex flex-col gap-2">
                <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">THE FILE (optional · up to 50 MB)</span>
                <input type="file" accept=".pdf,.epub,.txt,audio/*" onChange={(e) => setDraftFile(e.target.files?.[0] ?? null)} className="text-[0.8rem] text-[var(--l-60)]" />
              </label>
              <div className="mt-2 flex gap-3">
                <button onClick={() => setSheetOpen(false)} className="min-h-[48px] flex-1 rounded-full text-[0.86rem] text-[var(--l-60)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>Not yet</button>
                <button onClick={() => void publish()} disabled={busy} className="min-h-[48px] flex-1 rounded-full text-[0.86rem] font-medium text-black disabled:opacity-50" style={{ background: "var(--l-100)" }}>{busy ? "PLACING…" : "Place it"}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
