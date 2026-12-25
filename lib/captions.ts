"use client";

/* ============================================================
   THE CAPTIONS LEG — the host's speech, written as it is spoken.

   The engine is the browser's own Web Speech API (Chrome/Edge
   carry it natively; Safari/Firefox say no, and the room then
   says so honestly — no simulated captions). Final phrases are
   handed to the caller, which posts them on the bus as caption
   events; optional translation rides /api/translate when an
   engine is configured. Nothing here invents words.
   ============================================================ */

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean } & ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type RecognitionCtor = new () => SpeechRecognitionLike;

export function speechSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return !!(w.SpeechRecognition ?? w.webkitSpeechRecognition);
}

export type CaptionsHandle = {
  stop: () => void;
};

export type CaptionsOpts = {
  lang: string;                       // the host's spoken tongue ("en-US"…)
  onPartial: (text: string) => void;  // interim words — shown, never sent
  onFinal: (text: string) => void;    // a settled phrase — sent to the hall
  onError: (msg: string) => void;     // the engine's honest complaint
};

export function startCaptions(opts: CaptionsOpts): CaptionsHandle | null {
  if (!speechSupported()) {
    opts.onError("This browser does not carry live captions — Chrome or Edge on a desktop opens this door");
    return null;
  }
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as RecognitionCtor;
  const rec = new Ctor();
  rec.lang = opts.lang;
  rec.continuous = true;
  rec.interimResults = true;

  let alive = true;
  let stoppedByHand = false;

  rec.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i as number];
      const alt = r[0]?.transcript ?? "";
      if (r.isFinal) {
        const final = alt.trim();
        if (final) opts.onFinal(final);
      } else {
        interim += alt;
      }
    }
    opts.onPartial(interim.trim());
  };

  rec.onerror = (e) => {
    if (e.error === "no-speech" || e.error === "aborted") return; /* the engine's quiet breaths */
    if (e.error === "not-allowed" || e.error === "service-not-allowed") {
      alive = false;
      opts.onError("The microphone's words were declined for captions — allow the mic in the browser's bar");
      return;
    }
    if (e.error === "network") {
      opts.onError("The captions engine could not reach its service — the speech rides locally, captions rest");
      return;
    }
    opts.onError(`The captions engine stumbled (${e.error}) — it will keep trying`);
  };

  /* the engine ends itself after silence — a live hall needs it
     breathing again without the host's hand */
  rec.onend = () => {
    if (!alive || stoppedByHand) return;
    setTimeout(() => {
      if (!alive || stoppedByHand) return;
      try { rec.start(); } catch { /* already running */ }
    }, 350);
  };

  try { rec.start(); } catch (e) {
    opts.onError(e instanceof Error ? e.message : "the captions engine would not start");
    return null;
  }

  return {
    stop: () => {
      stoppedByHand = true;
      alive = false;
      try { rec.stop(); } catch { /* already stopped */ }
      opts.onPartial("");
    },
  };
}
