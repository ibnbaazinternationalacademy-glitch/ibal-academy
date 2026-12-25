"use client";

/* ============================================================
   PICTURE-IN-PICTURE — the stream leaves the page, honestly.

   Three engines, three doors:
   - Desktop Chrome/Edge/Firefox: the W3C Picture-in-Picture API
     (document.pictureInPictureEnabled).
   - iPadOS / macOS Safari: the element's own presentation-mode
     switch (webkitSetPresentationMode) — Apple's older door.
   - Android Chrome / older engines: no element PiP at all —
     the honest fallback is the app's own floating mini-player
     (the same stream bound to a small drifting vessel), which
     is what the caller renders when `mode()` returns "none".

   The stream itself never moves: a MediaStream may bind to any
   number of <video> elements, so the mini-player holds the same
   tracks while the stage keeps playing — or the stage is paused
   visually while PiP carries it (the engine's own choice).
   ============================================================ */

export type PiPMode = "native" | "webkit" | "none";

type PiPVideo = HTMLVideoElement & {
  webkitSetPresentationMode?: (mode: "picture-in-picture" | "inline") => void;
  webkitPresentationMode?: "picture-in-picture" | "inline";
};

export function pipMode(): PiPMode {
  if (typeof document === "undefined") return "none";
  if ("pictureInPictureEnabled" in document && document.pictureInPictureEnabled &&
      typeof HTMLVideoElement !== "undefined" && "requestPictureInPicture" in HTMLVideoElement.prototype) {
    return "native";
  }
  if (typeof HTMLVideoElement !== "undefined" && "webkitSetPresentationMode" in HTMLVideoElement.prototype) {
    return "webkit";
  }
  return "none";
}

/** Human words for the button — the door each engine gets. */
export function pipLabel(mode: PiPMode): string {
  if (mode === "native") return "Pop out — picture in picture";
  if (mode === "webkit") return "Pop out — floating video";
  return "Mini player — the stream floats";
}

/** Ask this video to leave the page. False when the engine
 *  refused — the caller then says so and offers the fallback. */
export async function enterPiP(video: HTMLVideoElement | null): Promise<boolean> {
  if (!video) return false;
  const el = video as PiPVideo;
  const mode = pipMode();
  try {
    if (mode === "native") {
      await el.requestPictureInPicture();
      return true;
    }
    if (mode === "webkit" && el.webkitSetPresentationMode) {
      el.webkitSetPresentationMode("picture-in-picture");
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export async function exitPiP(video: HTMLVideoElement | null): Promise<void> {
  if (!video) return;
  const el = video as PiPVideo;
  const mode = pipMode();
  try {
    if (mode === "native" && document.pictureInPictureElement) await document.exitPictureInPicture();
    else if (mode === "webkit" && el.webkitSetPresentationMode) el.webkitSetPresentationMode("inline");
  } catch { /* already out */ }
}

export function isPiPActive(video: HTMLVideoElement | null): boolean {
  if (!video) return false;
  const el = video as PiPVideo;
  if (document.pictureInPictureElement === video) return true;
  return el.webkitPresentationMode === "picture-in-picture";
}
