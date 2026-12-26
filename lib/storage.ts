"use client";

/* ============================================================
   THE VAULT LIFT — real bytes, carried honestly.

   Every bucket in this platform has a size limit and a path
   convention already written in the database (0002_storage.sql,
   0004): the FIRST path segment is the uploader's uid — except
   where a bucket's own law keys by something else (lesson
   videos key by course id, replays by session id, and the
   database checks the caller's authority itself). This module
   is the one door: it validates before the journey begins,
   carries progress as real measured bytes (XHR, not a fake
   bar), retries a transient failure once, and returns signed
   URLs for private rooms. No bucket, no policy, no network →
   an honest refusal, never a pretend success.
   ============================================================ */

import { supabase, isCloudConfigured } from "@/lib/supabase";

/* the buckets' own laws, mirrored from the storage migration */
export const BUCKET_LIMITS: Record<string, number> = {
  avatars: 2 * 1024 * 1024,
  "chat-media": 25 * 1024 * 1024,
  "voice-notes": 10 * 1024 * 1024,
  "lesson-videos": 2 * 1024 * 1024 * 1024,
  replays: 2 * 1024 * 1024 * 1024,
  "library-documents": 50 * 1024 * 1024,
  "group-resources": 50 * 1024 * 1024,
  "live-recordings": 5 * 1024 * 1024 * 1024,
  "institution-documents": 50 * 1024 * 1024,
  reels: 200 * 1024 * 1024,
};

export type UploadProgress = { sent: number; total: number; pct: number };

export type UploadResult =
  | { ok: true; path: string; size: number }
  | { ok: false; error: string };

function humanError(code: number | undefined, raw: string): string {
  if (code === 413) return "The file is larger than this room allows";
  if (code === 422 || /mime|type/i.test(raw)) return "The file's kind is not welcome in this bucket";
  if (/row.level|policy/i.test(raw)) return "This account may not write to that shelf";
  if (/duplicate|exists/i.test(raw)) return "A file with that name is already there";
  return raw || "The vault could not be reached";
}

/* one measured upload — progress from real bytes on the wire */
function xhrUpload(
  url: string,
  token: string,
  bucket: string,
  path: string,
  file: File,
  onProgress?: (p: UploadProgress) => void,
): Promise<UploadResult> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.setRequestHeader("authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", token);
    xhr.setRequestHeader("x-upsert", "true");
    xhr.timeout = 10 * 60 * 1000; /* a patient wire for big lessons */
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress({ sent: e.loaded, total: e.total, pct: Math.round((e.loaded / e.total) * 100) });
      }
    };
    const finish = (r: UploadResult) => resolve(r);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        finish({ ok: true, path, size: file.size });
      } else {
        let raw = "The vault refused the file";
        try { raw = JSON.parse(xhr.responseText)?.message ?? raw; } catch { /* the body speaks plainly */ }
        finish({ ok: false, error: humanError(xhr.status, raw) });
      }
    };
    xhr.onerror = () => finish({ ok: false, error: "The vault could not be reached" });
    xhr.ontimeout = () => finish({ ok: false, error: "The journey took too long — the wire gave up" });
    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
    void bucket;
  });
}

/* THE ONE DOOR — the caller's uid is forced onto the path unless the
   bucket's own convention carries the key (asGiven), in which case
   the database's policies verify the caller's authority themselves. */
export async function uploadFile(
  bucket: string,
  path: string,
  file: File,
  onProgress?: (p: UploadProgress) => void,
  opts?: { asGiven?: boolean },
): Promise<UploadResult> {
  if (!isCloudConfigured()) return { ok: false, error: "The platform runs locally — the vault is not wired here" };
  const limit = BUCKET_LIMITS[bucket];
  if (limit && file.size > limit) {
    return { ok: false, error: `The file is ${(file.size / 1048576).toFixed(1)} MB — this room allows ${(limit / 1048576).toFixed(0)} MB` };
  }
  const db = await supabase();
  if (!db) return { ok: false, error: "The vault is not wired here" };
  const { data: sess } = await db.auth.getSession();
  const token = sess?.session?.access_token;
  if (!token) return { ok: false, error: "Sign in first — the vault carries only real hands' files" };
  const { data: u } = await db.auth.getUser();
  const uid = u?.user?.id;
  if (!uid) return { ok: false, error: "The account could not be confirmed" };

  const segs = path.split("/").filter(Boolean);
  const safePath = opts?.asGiven
    ? segs.join("/")
    : segs[0] === uid ? segs.join("/") : [uid, ...segs].join("/");
  const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL || (window as unknown as { __IBAL_SUPABASE_URL__?: string }).__IBAL_SUPABASE_URL__}/storage/v1/object/${bucket}/${safePath}`;

  const first = await xhrUpload(url, token, bucket, safePath, file, onProgress);
  if (first.ok) return first;
  /* one patient retry — a dropped wire should not end the journey */
  if (/reached|gave up/i.test(first.error)) {
    const second = await xhrUpload(url, token, bucket, safePath, file, onProgress);
    return second;
  }
  return first;
}

export async function signedUrl(bucket: string, path: string, expiresSeconds = 3600): Promise<string | null> {
  if (!isCloudConfigured()) return null;
  const db = await supabase();
  if (!db) return null;
  const { data, error } = await db.storage.from(bucket).createSignedUrl(path, expiresSeconds);
  if (error || !data) return null;
  return data.signedUrl;
}

export async function publicUrl(bucket: string, path: string): Promise<string | null> {
  if (!isCloudConfigured()) return null;
  const db = await supabase();
  if (!db) return null;
  const { data } = await db.storage.from(bucket).getPublicUrl(path);
  return data?.publicUrl ?? null;
}

export async function removeFile(bucket: string, path: string): Promise<boolean> {
  if (!isCloudConfigured()) return false;
  const db = await supabase();
  if (!db) return false;
  const { error } = await db.storage.from(bucket).remove([path]);
  return !error;
}
