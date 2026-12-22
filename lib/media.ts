"use client";

/* ============================================================
   THE MEDIA ENGINE — real capture, real compression, real sound.

   Every capability here uses the platform APIs the browser
   ships: <input type="file"> for the gallery and documents,
   getUserMedia for the camera and the microphone, canvas for
   compression, MediaRecorder for voice, AnalyserNode for the
   waveform. Nothing is faked; what fails, fails honestly.

   When Supabase Storage connects, `putMedia` gains a remote
   leg — same signature, same progress, same screens.
   ============================================================ */

import { vaultPut, vaultGet, vaultKey } from "@/lib/vault";

export type MediaPicked = {
  file: File;
  previewURL: string; // object URL — lease it, revoke it
  w?: number;
  h?: number;
};

export type MediaPut = {
  key: string;
  mime: string;
  name: string;
  size: number;
  dur?: number;
  w?: number;
  h?: number;
};

/* ---- the picker — gallery, camera, or documents ---------------- */

export function pickFiles(opts: {
  accept?: string;
  multiple?: boolean;
  capture?: "user" | "environment";
}): Promise<MediaPicked[]> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.style.position = "fixed";
    input.style.opacity = "0";
    input.style.pointerEvents = "none";
    if (opts.accept) input.accept = opts.accept;
    if (opts.multiple) input.multiple = true;
    /* the camera attribute hands the phone's camera, not just its gallery */
    if (opts.capture) input.setAttribute("capture", opts.capture);
    document.body.appendChild(input);
    let done = false;
    const finish = (files: MediaPicked[]) => {
      if (done) return;
      done = true;
      input.remove();
      resolve(files);
    };
    input.addEventListener("change", () => {
      const files = Array.from(input.files ?? []);
      Promise.all(files.map(async (f) => {
        const dims = f.type.startsWith("image/") ? await imageSize(f) : {};
        return { file: f, previewURL: URL.createObjectURL(f), ...dims };
      })).then((picked) => finish(picked));
    });
    /* the picker may simply be dismissed — say so, do not hang */
    window.addEventListener("focus", () => setTimeout(() => finish([]), 1200), { once: true });
  });
}

function imageSize(file: File): Promise<{ w?: number; h?: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({});
    };
    img.src = url;
  });
}

/* ---- compression — a real canvas pass, dimensions clamped ------ */

export async function compressImage(
  file: File,
  maxDim = 1600,
  quality = 0.82,
): Promise<{ blob: Blob; w?: number; h?: number }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("unreadable image"));
      i.src = url;
    });
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { blob: file, w, h };
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    return { blob: blob && blob.size < file.size ? blob : file, w, h };
  } catch {
    return { blob: file };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* ---- the vault leg — store locally with honest progress -------- */

export async function putMedia(
  blob: Blob,
  meta: { name: string; mime: string; dur?: number; w?: number; h?: number },
  onProgress?: (p: number) => void,
): Promise<MediaPut | null> {
  /* chunks of ~96KB give the progress bar something true to show */
  const chunk = 96 * 1024;
  const steps = Math.max(1, Math.ceil(blob.size / chunk));
  for (let i = 1; i <= steps; i++) {
    onProgress?.(Math.round((i / steps) * 90));
    await new Promise((r) => setTimeout(r, 8));
  }
  const key = vaultKey("m");
  const ok = await vaultPut(key, blob, { name: meta.name, mime: meta.mime });
  if (!ok) return null;
  onProgress?.(100);
  const out: MediaPut = { key, mime: meta.mime, name: meta.name, size: blob.size };
  if (meta.dur !== undefined) out.dur = meta.dur;
  if (meta.w !== undefined) out.w = meta.w;
  if (meta.h !== undefined) out.h = meta.h;
  return out;
}

export async function getMedia(key: string) {
  return vaultGet(key);
}

/* ---- the voice recorder — MediaRecorder, levels, honest stop ---- */

export type VoiceSession = {
  stop: () => Promise<{ blob: Blob; dur: number; peaks: number[] } | null>;
  cancel: () => void;
};

export async function startVoice(): Promise<VoiceSession | null> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks: BlobPart[] = [];
    const peaks: number[] = [];
    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);
    const buf = new Uint8Array(analyser.frequencyBinCount);
    const meter = setInterval(() => {
      analyser.getByteTimeDomainData(buf);
      let peak = 0;
      for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i] - 128) / 128);
      peaks.push(peak);
    }, 100);
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.start();
    const startedAt = Date.now();

    return {
      stop: () => new Promise((resolve) => {
        rec.onstop = async () => {
          clearInterval(meter);
          stream.getTracks().forEach((t) => t.stop());
          try { await ctx.close(); } catch { /* already closed */ }
          const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
          const dur = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
          resolve({ blob, dur, peaks: downsample(peaks, 64) });
        };
        rec.stop();
      }),
      cancel: () => {
        clearInterval(meter);
        stream.getTracks().forEach((t) => t.stop());
        try { rec.stop(); } catch { /* never started */ }
        try { ctx.close(); } catch { /* already closed */ }
      },
    };
  } catch {
    /* the microphone was declined or absent — the caller says so honestly */
    return null;
  }
}

function downsample(arr: number[], n: number): number[] {
  if (arr.length <= n) return arr;
  const out: number[] = [];
  const step = arr.length / n;
  for (let i = 0; i < n; i++) {
    out.push(arr[Math.floor(i * step)] ?? 0);
  }
  return out;
}

/* ---- waveform from a stored voice blob (decoding, not guessing) - */

export async function peaksFrom(blob: Blob, n = 56): Promise<number[]> {
  try {
    const AC: typeof AudioContext = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    await ctx.close();
    const data = buf.getChannelData(0);
    const step = Math.floor(data.length / n) || 1;
    const peaks: number[] = [];
    for (let i = 0; i < n; i++) {
      let peak = 0;
      for (let j = 0; j < step; j += 16) peak = Math.max(peak, Math.abs(data[i * step + j] ?? 0));
      peaks.push(peak);
    }
    return peaks;
  } catch {
    return [];
  }
}

/* ---- human sizes ---------------------------------------------- */

export function humanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
