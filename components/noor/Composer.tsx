"use client";

/* ============================================================
   NOOR — the composer.
   The hand's end of the conversation: words, attachments
   (honest about their visibility at the moment of attachment),
   the camera, the clipboard, drag-and-drop, the microphone
   (held truthfully until the cloud leg), temporary chats, and
   the tools this hand may hold — each chip showing the door
   it opens, never pretending one that is locked.
   ============================================================ */

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Camera, Ghost, Mic, Paperclip, Plus, Square, Wrench, X } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { compressImage, pickFiles, startVoice } from "@/lib/media";
import { useIBAL } from "@/lib/store";
import CameraSheet, { type CameraResult } from "@/components/app/CameraSheet";
import type { NoorAttachment, NoorTool } from "@/lib/noor/types";
import { attachmentMeta } from "@/lib/noor/attachments";

const MAX_ATT = 4;

export function Composer({
  tools,
  streaming,
  temporary,
  onToggleTemporary,
  onAsk,
  onStop,
  draft,
  onDraftChange,
  registerTextarea,
  registerAddFiles,
}: {
  tools: NoorTool[];
  streaming: boolean;
  temporary: boolean;
  onToggleTemporary: () => void;
  onAsk: (text: string, attachments: NoorAttachment[], toolId?: string, opts?: { temporary?: boolean }) => void;
  onStop: () => void;
  draft: string;
  onDraftChange: (v: string) => void;
  registerTextarea: (el: HTMLTextAreaElement | null) => void;
  registerAddFiles?: (fn: ((files: File[]) => void) | null) => void;
}) {
  const { toast } = useIBAL();
  const [atts, setAtts] = useState<NoorAttachment[]>([]);
  const [recording, setRecording] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [camOpen, setCamOpen] = useState(false);
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const voiceRef = useRef<{ stop: () => Promise<{ blob: Blob; dur: number; peaks: number[] } | null>; cancel: () => void } | null>(null);

  /* ---- attachments: honest at the moment of handing -------------- */
  const addFiles = useCallback(async (files: File[]) => {
    if (!files.length) return;
    const room = MAX_ATT - atts.length;
    const list = files.slice(0, Math.max(0, room));
    if (files.length > list.length) toast(`Four attachments is the room this composer holds — ${files.length - list.length} waited outside`, "noor");
    const built: NoorAttachment[] = [];
    for (const f of list) {
      if (f.type.startsWith("image/")) {
        const { blob } = await compressImage(f, 1024, 0.8);
        const dataUrl = await new Promise<string>((res) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result));
          r.readAsDataURL(blob);
        });
        built.push({ id: `a${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ...attachmentMeta(f), preview: dataUrl });
      } else {
        built.push({ id: `a${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ...attachmentMeta(f) });
      }
    }
    setAtts((prev) => [...prev, ...built]);
  }, [atts.length, toast]);

  /* drag-and-drop lands here from the workspace overlay */
  useEffect(() => {
    if (!registerAddFiles) return;
    registerAddFiles((files: File[]) => { void addFiles(files); });
    return () => registerAddFiles(null);
  }, [registerAddFiles, addFiles]);

  const pick = async (capture?: "user" | "environment") => {
    const picked = await pickFiles({ multiple: !capture, capture });
    await addFiles(picked.map((p) => p.file));
  };

  /* the camera — a real preview, a real frame, handed like any file.
     The gallery picker stays for phones, where the native lens is
     the camera they trust. */
  const acceptCamera = async (r: CameraResult) => {
    setCamOpen(false);
    const f = new File([r.blob], `photo-${Date.now()}.jpg`, { type: "image/jpeg" });
    await addFiles([f]);
  };

  /* paste — images and files land as attachments, text stays text */
  const onPaste = (e: React.ClipboardEvent) => {
    const files = Array.from(e.clipboardData?.files ?? []);
    if (files.length) {
      e.preventDefault();
      void addFiles(files);
    }
  };

  /* ---- the microphone — held honestly ---------------------------- */
  const record = async () => {
    if (recording) {
      voiceRef.current?.cancel();
      voiceRef.current = null;
      setRecording(false);
      return;
    }
    try {
      const session = await startVoice();
      if (!session) {
        toast("The microphone was declined — the keyboard still answers", "noor");
        return;
      }
      voiceRef.current = session;
      setRecording(true);
      const result = await session.stop();
      voiceRef.current = null;
      setRecording(false);
      if (!result) return;
      const f = new File([result.blob], `voice-note-${result.dur}s.webm`, { type: result.blob.type || "audio/webm" });
      setAtts((prev) => prev.length >= MAX_ATT ? prev : [...prev, { id: `a${Date.now()}`, ...attachmentMeta(f) }]);
      toast(`Voice held — ${result.dur}s. Speech-to-text arrives with the platform's cloud leg; your typed words carry the meaning meanwhile`, "noor");
    } catch {
      setRecording(false);
    }
  };

  const send = () => {
    if (streaming) return;
    if (!draft.trim() && atts.length === 0) return;
    onAsk(draft, atts, undefined, { temporary });
    setAtts([]);
    onDraftChange("");
    if (taRef.current) taRef.current.style.height = "";
  };

  const sendTool = (t: NoorTool) => {
    setToolsOpen(false);
    if (!draft.trim()) {
      onAsk(t.label, [], t.id, { temporary });
      return;
    }
    onAsk(draft, atts, t.id, { temporary });
    setAtts([]);
    onDraftChange("");
  };

  const grow = (el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = `${Math.min(180, el.scrollHeight)}px`;
  };

  return (
    <div className="flex flex-col gap-2.5">
      {/* attachments row */}
      <AnimatePresence initial={false}>
        {atts.length > 0 && (
          <motion.div key="atts" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} className="flex flex-wrap gap-2">
            {atts.map((a) => (
              <span key={a.id} className="group relative" title={a.honest}>
                {a.preview ? (
                  <span className="block h-16 w-16 overflow-hidden rounded-[var(--r-sm)] border border-[var(--l-10)]">
                    <img src={a.preview} alt={a.name} className="h-full w-full object-cover" />
                  </span>
                ) : (
                  <span className="flex max-w-[220px] items-center gap-2 rounded-[var(--r-sm)] border border-[var(--l-10)] px-3 py-2">
                    <span className="mono rounded-[4px] px-1.5 py-0.5 text-[0.48rem] tracking-[0.08em] text-[var(--noor)]" style={{ background: "rgba(239,230,209,0.1)" }}>{a.kind.slice(0, 4).toUpperCase()}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-[0.72rem] text-[var(--l-60)]">{a.name}</span>
                      <span className="mono block text-[0.5rem] text-[var(--l-20)]">{a.size}</span>
                    </span>
                  </span>
                )}
                <button
                  onClick={() => setAtts((prev) => prev.filter((x) => x.id !== a.id))}
                  aria-label={`Remove ${a.name}`}
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-[var(--l-10)]"
                  style={{ background: "var(--s-abyss)" }}
                >
                  <X size={10} color="var(--l-60)" />
                </button>
              </span>
            ))}
          </motion.div>
        )}
        {recording && (
          <motion.div key="rec" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2.5 rounded-[var(--r-md)] border border-[var(--l-10)] px-4 py-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute h-full w-full animate-ping rounded-full opacity-60" style={{ background: "var(--live)" }} />
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--live)" }} />
            </span>
            <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">LISTENING — THE VOICE IS HELD, NOT YET UNDERSTOOD</span>
            <button className="ml-auto text-[0.72rem] text-[var(--l-40)]" onClick={record}>cancel</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* tools this hand may hold */}
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tools.slice(0, 4).map((t) => (
          <button
            key={t.id}
            onClick={() => sendTool(t)}
            title={t.note}
            className="mono flex min-h-[34px] shrink-0 items-center gap-2 rounded-full border border-[var(--l-10)] px-3.5 text-[0.54rem] tracking-[0.12em] text-[var(--l-40)] transition-colors hover:border-[rgba(239,230,209,0.3)] hover:text-[var(--l-80)]"
          >
            <Wrench size={10} strokeWidth={1.7} color="var(--noor)" /> {t.label.toUpperCase()}
          </button>
        ))}
        {tools.length > 4 && (
          <button
            onClick={() => setToolsOpen((v) => !v)}
            className="mono flex min-h-[34px] shrink-0 items-center gap-2 rounded-full border border-[var(--l-10)] px-3.5 text-[0.54rem] tracking-[0.12em] text-[var(--l-40)] transition-colors hover:text-[var(--l-80)]"
            aria-expanded={toolsOpen}
          >
            <Plus size={10} strokeWidth={1.7} /> ALL TOOLS
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {toolsOpen && (
          <motion.div
            key="tools"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: DUR.swift, ease: EASE.glide }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap gap-2 rounded-[var(--r-md)] border border-[var(--l-06)] p-3">
              {tools.map((t) => (
                <button
                  key={t.id}
                  onClick={() => sendTool(t)}
                  title={t.note}
                  className="mono flex min-h-[34px] items-center gap-2 rounded-full border border-[var(--l-10)] px-3 text-[0.54rem] tracking-[0.12em] text-[var(--l-40)] transition-colors hover:text-[var(--l-80)]"
                >
                  <Wrench size={10} strokeWidth={1.7} color="var(--noor)" /> {t.label.toUpperCase()}
                </button>
              ))}
              <p className="mono w-full pt-1 text-[0.5rem] leading-[1.8] tracking-[0.12em] text-[var(--l-20)]">
                EVERY TOOL SHOWS THE PERMISSION IT USES · A DENIED TOOL NAMES THE DOOR · NOTHING FAKES A RESULT
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* the input field */}
      <div className="glass glass--prism grain flex items-end gap-2 rounded-[var(--r-lg)] p-2.5">
        <button onClick={() => pick()} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--r-sm)] transition-colors hover:bg-[rgba(255,255,255,0.06)]" aria-label="Attach images or documents">
          <Paperclip size={16} strokeWidth={1.7} color="var(--l-40)" />
        </button>
        <button onClick={() => setCamOpen(true)} className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-[var(--r-sm)] transition-colors hover:bg-[rgba(255,255,255,0.06)] sm:flex" aria-label="Take a photo">
          <Camera size={16} strokeWidth={1.7} color="var(--l-40)" />
        </button>
        <button
          onClick={record}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--r-sm)] transition-colors hover:bg-[rgba(255,255,255,0.06)] ${recording ? "animate-pulse" : ""}`}
          aria-label={recording ? "Cancel the voice note" : "Record a voice note"}
        >
          <Mic size={16} strokeWidth={1.7} color={recording ? "var(--live)" : "var(--l-40)"} />
        </button>
        <button
          onClick={onToggleTemporary}
          className={`hidden h-11 w-11 shrink-0 items-center justify-center rounded-[var(--r-sm)] transition-colors sm:flex ${temporary ? "bg-[rgba(239,230,209,0.12)]" : "hover:bg-[rgba(255,255,255,0.06)]"}`}
          aria-label={temporary ? "Temporary chat is on — nothing will be remembered" : "Turn on a temporary chat"}
          title={temporary ? "TEMPORARY CHAT — REMEMBERED BY NO ONE" : "TEMPORARY CHAT"}
        >
          <Ghost size={16} strokeWidth={1.7} color={temporary ? "var(--noor)" : "var(--l-40)"} />
        </button>
        <textarea
          ref={(el) => { taRef.current = el; registerTextarea(el); }}
          value={draft}
          onChange={(e) => { onDraftChange(e.target.value); grow(e.target); }}
          onPaste={onPaste}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          rows={1}
          placeholder={temporary ? "A temporary chat — nothing here will be remembered…" : "Ask Noor anything — sources cited, numbers never invented…"}
          aria-label="Ask Noor"
          className="max-h-[180px] min-h-[44px] flex-1 resize-none bg-transparent px-1 py-3 text-[0.9rem] leading-[1.7] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
        />
        {streaming ? (
          <button
            onClick={onStop}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[rgba(239,230,209,0.4)] transition-transform active:scale-95"
            aria-label="Stop the answer"
            title="Stop — the words so far stand"
          >
            <Square size={13} strokeWidth={2} color="var(--noor)" />
          </button>
        ) : (
          <button
            onClick={send}
            disabled={!draft.trim() && atts.length === 0}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-30"
            style={{ background: "var(--accent-solid)" }}
            aria-label="Send to Noor"
          >
            <ArrowUp size={16} strokeWidth={2} color="var(--accent-solid-ink)" />
          </button>
        )}
      </div>

      <p className="mono text-center text-[0.5rem] leading-[1.9] tracking-[0.14em] text-[var(--l-20)]">
        🧪 NOOR AI (EXPERIMENTAL) · READS ONLY WHAT THE PLATFORM SHOWS · TOOLS OBEY THE RBAC MATRIX · MEMORY IS YOURS
      </p>

      <CameraSheet open={camOpen} onClose={() => setCamOpen(false)} onCapture={(r) => void acceptCamera(r)} label="A photograph for Noor" />
    </div>
  );
}
