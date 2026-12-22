"use client";

/* ============================================================
   NOOR — attachment honesty.
   What Noor can truly see in a file, said at the moment the
   file is handed over. Images are compressed on-device and
   shown as previews; documents hold their names and weights;
   nothing claims a reading it cannot do.
   ============================================================ */

import type { NoorAttachment } from "./types";

export function attachmentMeta(f: { name: string; type: string; size: number }): Omit<NoorAttachment, "id" | "preview"> {
  const type = f.type || "";
  const ext = f.name.includes(".") ? f.name.split(".").pop()!.toLowerCase() : "";
  const kb = Math.max(1, Math.round(f.size / 1024));
  const size = kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;

  const kind: NoorAttachment["kind"] = type.startsWith("image/")
    ? "image"
    : type === "application/pdf" || ext === "pdf"
      ? "pdf"
      : type.includes("word") || type.includes("officedocument") || ["doc", "docx", "ppt", "pptx", "xls", "xlsx"].includes(ext)
        ? "document"
        : type.startsWith("audio/")
          ? "audio"
          : type.startsWith("video/")
            ? "video"
            : ext === "md"
              ? "markdown"
              : type.startsWith("text/") || ["txt", "csv", "json", "ts"].includes(ext)
                ? "text"
                : "file";

  const honest = kind === "image"
    ? "I can see the image you handed me — its name and shape, shown here as a preview. Reading what is inside arrives with the platform's cloud leg; until then, tell me what you see and I will work from your words, honestly."
    : kind === "pdf" || kind === "document"
      ? "I can hold the document — its name and weight are real to me. Deep page-reading arrives with the platform's cloud leg; paste any passage and I will work it honestly in the meantime."
      : kind === "text" || kind === "markdown"
        ? "Text I can truly read once it is pasted — paste the passage and I will work it word by word. Reading attached files directly arrives with the cloud leg."
        : kind === "audio" || kind === "video"
          ? "The recording is held beside our conversation — its length is real. Speech-to-text arrives with the platform's cloud leg; until then your typed words carry the meaning."
          : "I hold the file beside our conversation; I will not claim to read what I cannot yet.";

  return { name: f.name, kind, size, mime: type || "unknown", honest };
}
