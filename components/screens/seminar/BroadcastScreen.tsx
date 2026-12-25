"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AudioLines, Camera, CameraOff, ChevronLeft, Eye, Flag, Heart, MessageCircle, Mic, MicOff, MonitorUp,
  Radio, RefreshCw, Send, Share2, Shield, UserPlus, Users, Volume2, VolumeX, X,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { can } from "@/lib/roles";
import { SEMINAR } from "@/lib/data-core";
import { Avatar } from "@/components/ui/controls";
import type { ReactionKey } from "@/components/lumen/ReactionBar";
import { ReactionLayer, LiveReactButton } from "@/components/lumen/live/LiveReactions";
import PinnedMessage from "@/components/lumen/live/PinnedMessage";
import { ImmersiveSheet } from "@/components/lumen/immersive/immersive";
import {
  joinLive, startRecording, rememberRecording,
  type LiveHandle, type RoomState, type BusChat, type BusReport, type RecSession,
} from "@/lib/liveBus";
import { createHostAuthority, openRoomOnLedger } from "@/lib/liveRoom";
import { openLiveSession, endLiveSession, registerForSession, markMyAttendance, persistLiveChat, saveReplayPath, pullLiveSessions, hydrateLiveChat } from "@/lib/cloud";
import { uploadFile } from "@/lib/storage";
import {
  rigStart, rigStop, rigSetMic, rigSetVideo, rigSwitchCamera, rigShareScreen,
  stopScreenShare, rigStreamRef, subscribeRig, startPublisher, attachSubscriber,
  loadTurnConfig,
  type RigState, type PublisherHandle, type PublisherStats, type SubscriberHandle,
} from "@/lib/broadcast";
import FloatingComments from "@/components/lumen/live/FloatingComments";
import { ExperimentalBanner, StreamIdChip, LiveSignupPrompt, signupPromptDismissed } from "@/components/lumen/live/StreamBadge";
import { PiPControl, FloatingMiniVideo, useStagePiP } from "@/components/lumen/live/VideoMiniPlayer";
import CaptionBar, { type CaptionView } from "@/components/lumen/live/CaptionBar";
import { startCaptions, speechSupported, type CaptionsHandle } from "@/lib/captions";
import { translateText, translationAvailable } from "@/lib/translate";
import { filterComment, filterComments, filterRefusal } from "@/lib/chatFilter";
import {
  newStreamId, buildShareLink, myShareCode, openWhatsApp, captureRefFromURL,
  consumeStoredInvite, rememberStreamForSession,
} from "@/lib/streamId";
import AuthSheet from "./AuthSheet";
import HostPanel from "./HostPanel";

/* ============================================================
   THE BROADCAST — IBAL's public livestream hall.

   This is not a classroom. One host, one camera, one hall of
   hands: a red LIVE lamp that only lights when a real host
   opened a real room, a video stage that carries the host's
   actual WebRTC stream, a chat that travels, reactions that
   rise, a viewer count counted from real presence heartbeats.

   THE HONESTY LAW OF THIS HALL: every number on this screen is
   measured (presence, RTT, bitrate, elapsed) — nothing is
   decorative, nothing is simulated, nothing is seeded. Guests
   watch and hear; speaking, reacting, following and reporting
   belong to accounts. The host's tools act on the real bus and
   the real rig or they do not ship.
   ============================================================ */

const ROOM = "live:seminar";

/* the honest copy path — a link that cannot be placed on the clipboard
   is still shown in full: the hand must never leave empty */
const legacyCopy = (text: string): boolean => {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch { return false; }
};

export default function BroadcastScreen({
  standalone = false,
  autoOpen: autoOpenProp = false,
}: {
  autoOpen?: boolean;    /* the door already turned the camera on — open the room on arrival */
  standalone?: boolean;  /* arrived by direct URL — the room's own page */
}) {
  const { go, user, toast, follows, toggleFollow } = useIBAL();
  const guest = !user;

  /* the door's GO LIVE hands its intent over as a TTL flag — it
     stays alive until the room truly opens (or twelve seconds pass),
     so a remount mid-open re-opens instead of landing as a viewer */
  const [autoOpen] = useState(() => {
    try { return sessionStorage.getItem("ibal.broadcast.autoOpen") === "1" || autoOpenProp; }
    catch { return autoOpenProp; }
  });

  /* ---- the bus ---------------------------------------------------- */
  const busRef = useRef<LiveHandle | null>(null);
  const roomStateRef = useRef<RoomState | null>(null);
  const userRef = useRef<typeof user>(user);
  userRef.current = user;
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [peers, setPeers] = useState<{ id: string; name: string; role: "host" | "audience" }[]>([]);
  const [chat, setChat] = useState<BusChat[]>([]);
  const [reports, setReports] = useState<BusReport[]>([]);
  const [pulse, setPulse] = useState<{ id: number; k: ReactionKey } | null>(null);
  const pulseId = useRef(0);
  const peakRef = useRef(1);
  const chatCountRef = useRef(0);
  const firesRef = useRef(0);
  const [rtt, setRtt] = useState<number | null>(null);
  const [selfMutedUntil, setSelfMutedUntil] = useState(0);

  /* the open intent's TTL — the flag rests only when the room is truly
     open; a remount before that re-opens the same room */
  useEffect(() => {
    if (!autoOpen) return;
    const clear = () => { try { sessionStorage.removeItem("ibal.broadcast.autoOpen"); } catch { /* private mode */ } };
    if (roomState?.status === "open") { clear(); return; }
    const t = setTimeout(clear, 12000);
    return () => clearTimeout(t);
     
  }, [autoOpen, roomState?.status]);

  /* ---- the rig and the WebRTC legs --------------------------------- */
  const [rig, setRig] = useState<RigState>(() => ({
    status: "idle", error: null, hasVideo: false, hasAudio: false,
    videoOn: false, micOn: false, facing: "user", sharing: false, label: "",
  }));
  const [remote, setRemote] = useState<MediaStream | null>(null);
  const [pcState, setPcState] = useState<RTCPeerConnectionState | "new">("new");
  const [pubStats, setPubStats] = useState<PublisherStats>({ viewers: 0, sending: false, kbps: 0, rttMs: null });
  const pubRef = useRef<PublisherHandle | null>(null);
  const subRef = useRef<SubscriberHandle | null>(null);
  const remoteRef = useRef<MediaStream | null>(null);
  const [needsSound, setNeedsSound] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  /* THE STAGE'S POP-OUT — PiP where the engine allows it, the app's
     own mini player where it does not; both carry the same stream */
  const pip = useStagePiP(videoRef);
  const [hostPanel, setHostPanel] = useState(false);
  const [recSession, setRecSession] = useState<RecSession | null>(null);
  const [recording, setRecording] = useState(false);
  const [recPaused, setRecPaused] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authIntent, setAuthIntent] = useState("Join the conversation");
  /* THE CAPTIONS — the host's speech, written as it is spoken; a
     viewer reads the room's tongue and, when a translation engine
     answers, the second line beneath it */
  const [caption, setCaption] = useState<CaptionView | null>(null);
  const capRef = useRef<CaptionsHandle | null>(null);
  const [captionsOn, setCaptionsOn] = useState(false);
  const translateOkRef = useRef<boolean | null>(null);
  const [chatDraft, setChatDraft] = useState("");
  const [chatSheet, setChatSheet] = useState(false);
  const helloTries = useRef(0);
  const lastSendRef = useRef(0);
  /* THE LISTENING CLOCK — a stranger arriving before the host must
     never hear "the hall is answering" forever: after the legs have
     had their honest window to speak, the hall says it is quiet. A
     state that arrives later still wakes the room. */
  const [legsSettled, setLegsSettled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLegsSettled(true), 4500);
    return () => clearTimeout(t);
  }, []);
  /* THE CLEAN EXIT — an ended hall is never a dead end: the closing
     card holds its stats, then the room walks the hand to the
     seminar's own page. One tap cancels; the hand stays if it wants. */
  const [redirectIn, setRedirectIn] = useState<number | null>(null);
  const [redirectCanceled, setRedirectCanceled] = useState(false);
  useEffect(() => {
    if (roomState?.status !== "ended") { setRedirectIn(null); setRedirectCanceled(false); return; }
    setRedirectIn(14);
    const iv = setInterval(() => setRedirectIn((n) => (n === null ? null : n - 1)), 1000);
    return () => clearInterval(iv);
  }, [roomState?.status]);
  useEffect(() => {
    if (redirectCanceled || redirectIn === null) return;
    if (redirectIn <= 0) go("seminar");
  }, [redirectIn, redirectCanceled, go]);
  /* THE LIVE MEMORY — the session's own row in the platform's ledger:
     the host opens it at GO LIVE, every signed-in hand registers into
     it, the words persist into it, the replay lands on its shelf */
  const sessionRef = useRef<string | null>(null);
  const joinedAtRef = useRef<number>(0);
  /* the host's heartbeat stopped mid-evening — the room says so instead
     of promising a stream nobody is sending */
  const [hostSilent, setHostSilent] = useState(false);

  const roomOpen = roomState?.status === "open";
  const iAmHost = roomState ? roomState.hostId === busRef.current?.id : false;
  const hostView = iAmHost; /* the host's own screen — preview + tools */

  /* the room's honest face follows the rig: a dead camera stops
     promising a stream, a recovered one resumes it */
  useEffect(() => {
    if (!hostView || !roomOpen || roomState?.status === "ended") return;
    if (rig.status === "error" && roomState?.streaming) busRef.current?.patchState({ streaming: false });
    if (rig.status === "live" && roomState?.streaming === false) busRef.current?.patchState({ streaming: true });
     
  }, [hostView, roomOpen, roomState?.status, roomState?.streaming, rig.status]);

  /* ---- join the room ------------------------------------------------ */
  useEffect(() => {
    /* the relay's coordinates merge the moment they arrive — every
       peer connection born after this carries the TURN door with it */
    void loadTurnConfig();
    /* a remount mid-open brings its own camera — the rig is the single
       owner, so this is a no-op when the door already lit it */
    if (autoOpen && !rigStreamRef()) void rigStart().then(() => { /* the publisher's effect wakes with the rig */ });
    /* THE STREAM'S OWN NAME — minted once per evening, before the bus
       opens: the state, the share links and the replay all name the
       same gathering. A viewer takes the id from the bus instead. */
    const mintedStreamId = autoOpen ? newStreamId() : undefined;
    const handle = joinLive(
      ROOM,
      { name: user?.name ?? "Guest", isHost: autoOpen, authUid: user && !user.guest ? user.id : null },
      autoOpen
        ? { title: SEMINAR.title, host: user?.name ?? "The host", hostId: "", streamId: mintedStreamId, streaming: true, slowMode: false, pinned: null, poll: null }
        : null,
      {
        onState: (s) => { roomStateRef.current = s; setRoomState(s); },
        onPresence: (list) => {
          setPeers(list);
          peakRef.current = Math.max(peakRef.current, list.length + 1);
        },
        onChat: (msg, deleted) => {
          if (deleted) {
            setChat((cs) => cs.map((c) => (c.id === deleted.id ? { ...c, deleted: true } : c)));
            return;
          }
          setChat((cs) => (cs.some((c) => c.id === msg.id) ? cs : [...cs, msg]));
          chatCountRef.current += 1;
        },
        onReaction: (r) => setPulse({ id: ++pulseId.current, k: r.key as ReactionKey }),
        onReport: (r) => {
          setReports((rs) => (rs.some((x) => x.from === r.from && x.at === r.at) ? rs : [...rs, r]));
          if (can(userRef.current?.role, "host.live")) toast(`${r.name} reported: ${r.text.slice(0, 60)}`, "live");
        },
        onMute: ({ target, until }) => {
          if (target === handle?.id) {
            setSelfMutedUntil(until);
            toast("The host rested your voice for ten minutes — watching continues", "ok");
          }
        },
        onSignal: (ev) => {
          if (ev.t === "sig-hello") { pubRef.current?.addPeer(ev.from); return; }
          if (ev.t === "sig-answer") { pubRef.current?.accept(ev.from, ev.sdp); return; }
          if (ev.t === "sig-ice") {
            /* ICE from the room's host feeds my subscriber; ICE from a viewer feeds the publisher */
            if (roomStateRef.current?.hostId && ev.from === roomStateRef.current.hostId) subRef.current?.ice(ev.from, ev.cand);
            else pubRef.current?.ice(ev.from, ev.cand);
            return;
          }
          if (ev.t === "sig-offer") subRef.current?.offer(ev.from, ev.sdp);
        },
        onRTT: (ms) => setRtt(ms),
        onCaption: (c) => {
          /* the host's words, written; when a translation engine answers
             on this device, the second tongue rides beneath — probed
             once, honestly, never guessed */
          setCaption({ id: c.id, text: c.text, ar: c.ar });
          if (c.ar) return;
          void (async () => {
            if (translateOkRef.current === null) translateOkRef.current = await translationAvailable();
            if (!translateOkRef.current) return;
            const r = await translateText(c.text, "ar");
            if (r.ok) setCaption((cur) => (cur && cur.id === c.id && !cur.ar ? { ...cur, ar: r.text } : cur));
          })();
        },
        onStale: () => {
          /* the host vanished — never an eternal CONNECTING */
          setHostSilent(true);
          setRoomState(null);
        },
      },
    );
    busRef.current = handle;

    /* THE EVENING'S LEDGER — the room the door's flag opened is the
       room the ledger remembers: the row opens with the hall and the
       host's own seat registers into it. Without this row the platform
       keeps no evening: no attendance, no kept words, no replay shelf.
       The room's AUTHORITY is minted with it: the host's key is
       published in the row and every state, moderation and signaling
       envelope from this hand is signed from that moment on — no
       stranger's word can end or hijack the gathering. */
    if (autoOpen && user && !user.guest) {
      void (async () => {
        const r = await openLiveSession(SEMINAR.title, ROOM);
        if (r.ok) {
          sessionRef.current = r.sessionId;
          /* the evening's row and the stream's name are bound together
             on this device — the replay screen can then say which
             gathering a kept replay belongs to */
          if (mintedStreamId) rememberStreamForSession(r.sessionId, mintedStreamId);
          joinedAtRef.current = Date.now();
          await registerForSession(r.sessionId);
          const auth = await createHostAuthority();
          if (!auth) {
            toast("The hall is live, but this browser cannot mint its key — the gathering holds on this screen only.", "ok");
            return;
          }
          const seq = await openRoomOnLedger(ROOM, SEMINAR.title, mintedStreamId ?? null, auth.pubkeyB64, r.sessionId);
          if (seq === null) {
            toast("The platform would not vouch for this room — the gathering holds on this screen only.", "ok");
            return;
          }
          handle?.armHost(auth, user.id, seq);
        } else {
          toast(`The hall is live, but its record could not open — ${r.error}. The gathering holds on this screen only.`, "live");
        }
      })();
    }

    /* the subscriber exists even before an offer — the offer may arrive any heartbeat */
    subRef.current = attachSubscriber(
      handle?.id ?? "",
      (ev) => handle?.signal(ev),
      (stream) => {
        remoteRef.current = stream;
        setRemote(stream);
        if (!stream) setPcState("new");
      },
      (st) => setPcState(st),
    );

    return () => {
      /* the host that leaves the hall closes it — no ghost rooms,
         no orphan cameras: the rig dies with its owner, and the
         ledger's row closes with the evening it remembers */
      capRef.current?.stop();
      capRef.current = null;
      if (autoOpen && handle) {
        handle.end();
        rigStop();
        pubRef.current?.close();
        if (sessionRef.current) {
          const sid = sessionRef.current;
          const minutes = joinedAtRef.current ? Math.round((Date.now() - joinedAtRef.current) / 60000) : 0;
          void markMyAttendance(sid, minutes, chatCountRef.current > 0).then(() => endLiveSession(sid));
          sessionRef.current = null;
        }
      }
      /* a viewer's seat also writes its minutes before it goes —
         the ledger keeps the honest count of the time held */
      if (!autoOpen && sessionRef.current && joinedAtRef.current) {
        const minutes = Math.round((Date.now() - joinedAtRef.current) / 60000);
        void markMyAttendance(sessionRef.current, minutes, chatCountRef.current > 0);
      }
      subRef.current?.close();
      handle?.leave();
      busRef.current = null;
      remoteRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* the rig's state, subscribed once */
  useEffect(() => subscribeRig(setRig), []);

  /* THE INVITATION — a hand that arrived by a shared link is greeted
     by it; once an account exists the invitation is consumed: one
     honest greeting, then it rests */
  useEffect(() => {
    const inv = captureRefFromURL();
    if (inv?.ref) toast(`You came by invitation — ${inv.ref} is honored on this device`, "noor");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!user || user.guest) return;
    const inv = consumeStoredInvite();
    if (inv?.ref) toast(`Welcome — the invitation (${inv.ref}) traveled with you`, "noor");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  /* the tab's return is a sync event — a long-hidden video element
     can drift or stall; a visible tab re-kicks playback so voice and
     picture stay one breath apart (the engine holds A/V together
     inside one MediaStream; this guards the edge cases around it) */
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState !== "visible") return;
      const el = videoRef.current;
      if (!el || !el.srcObject || !el.paused) return;
      el.play().catch(() => { /* the tap below unlocks it */ });
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  /* THE NOISE GATE — the words that float over the stage have already
     passed it: junk, floods, links and gibberish never rise */
  const floatingFeed = useMemo(
    () => filterComments(chat, 6).map((c) => ({
      id: c.id,
      name: c.name,
      text: c.text,
      mine: c.who === busRef.current?.id,
      deleted: c.deleted,
    })),
    [chat],
  );
  /* the prompt's dismissal lifts the pinned word back down — one
     state so the two never fight for the same corner */
  const [promptGone, setPromptGone] = useState(() => signupPromptDismissed());

  /* THE SIGNED-IN SEAT — when the hall is open and the hand is real,
     it registers into the session's ledger: the seat is held, the
     earlier words are hydrated back into the room, the minutes count */
  useEffect(() => {
    if (!roomOpen || !user || user.guest) return;
    let alive = true;
    void (async () => {
      const r = await pullLiveSessions(10);
      if (!alive) return;
      const live = r.sessions.find((s) => s.room === ROOM && s.status === "live");
      if (!live) return;
      sessionRef.current = live.id;
      joinedAtRef.current = Date.now();
      await registerForSession(live.id);
      const hist = await hydrateLiveChat(live.id, 80);
      if (alive && hist.ok && hist.msgs.length) {
        setChat((cs) => {
          const ids = new Set(cs.map((c) => c.id));
          const add = hist.msgs
            .filter((m) => !ids.has(m.id))
            .map((m) => ({ id: m.id, room: ROOM, who: m.senderId, name: m.senderName, text: m.body, at: m.at, deleted: false }) as BusChat);
          return [...add, ...cs];
        });
      }
    })();
    return () => { alive = false; };
     
  }, [roomOpen, user]);

  /* ---- the host's publisher: born when the rig goes live ------------- */
  useEffect(() => {
    if (!iAmHost || !rigStreamRef() || pubRef.current) return;
    pubRef.current = startPublisher((ev) => busRef.current?.signal(ev), setPubStats);
    return () => { pubRef.current?.close(); pubRef.current = null; };
     
  }, [iAmHost, rig.status]);

  /* the camera came back after its death — the senders must carry
     the new tracks, or the hall watches a frozen lamp forever */
  useEffect(() => {
    if (iAmHost && rig.status === "live") pubRef.current?.swapTracks();
     
  }, [iAmHost, rig.status]);

  /* ---- the viewer asks for the stream until it flows ------------------ */
  useEffect(() => {
    if (!roomOpen || iAmHost || !roomState?.streaming) return;
    const ask = () => {
      if (remoteRef.current || helloTries.current > 12) return;
      helloTries.current += 1;
      busRef.current?.signal({ t: "sig-hello", room: ROOM, from: "" });
    };
    ask();
    const iv = setInterval(ask, 2600);
    return () => clearInterval(iv);
     
  }, [roomOpen, roomState?.streaming, iAmHost]);

  /* the room's line, measured — a ping every four seconds */
  useEffect(() => {
    if (!roomOpen) return;
    const iv = setInterval(() => busRef.current?.ping(), 4000);
    return () => clearInterval(iv);
  }, [roomOpen]);

  /* ---- the stage's video element -------------------------------------- */
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const stream = hostView ? rigStreamRef() : remote;
    if (!stream) { el.srcObject = null; return; }
    if (el.srcObject !== stream) el.srcObject = stream;
    if (hostView) {
      el.muted = true; /* the host never hears their own echo */
      el.play().catch(() => { /* preview needs no sound */ });
      return;
    }
    if (soundOn) {
      el.muted = false;
      el.play().catch(() => { el.muted = true; setNeedsSound(true); });
    } else {
      /* a gesture on the page may already allow sound — try it first */
      el.muted = false;
      el.play().catch(() => {
        el.muted = true;
        setNeedsSound(true);
        el.play().catch(() => { /* the tap below unlocks it */ });
      });
    }
  }, [remote, hostView, soundOn, needsSound, rig.status]);

  /* ---- the clock -------------------------------------------------------- */
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!roomOpen || !roomState?.startedAt) return;
    const tick = () => setElapsed(Math.max(0, Math.round((Date.now() - (roomState.startedAt ?? Date.now())) / 1000)));
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [roomOpen, roomState?.startedAt]);

  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  const viewers = (roomState && roomOpen ? peers.length + 1 : 0);
  const hostName = roomState?.host || "The host";
  const hostInitials = useMemo(() => hostName.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase(), [hostName]);

  /* connection quality — measured, never simulated */
  const quality = (() => {
    if (hostView) return pubStats.sending ? "STEADY" : "SENDING";
    if (remote && (pcState === "connected")) return (rtt ?? 0) < 450 ? "STEADY" : "RECOVERING";
    if (pcState === "connected") return "STEADY";
    if (roomState?.streaming) return "CONNECTING";
    return "OPEN";
  })();
  const qualityColor = quality === "STEADY" || quality === "SENDING" ? "var(--ok)" : quality === "CONNECTING" ? "var(--warn)" : "var(--l-40)";

  /* ---- actions ----------------------------------------------------------- */

  const gate = (intent: string) => {
    if (!guest) return false;
    setAuthIntent(intent);
    setAuthOpen(true);
    return true;
  };

  const sendChat = () => {
    const t = chatDraft.trim();
    if (!t) return;
    if (gate("Speak into the room")) return;
    /* THE NOISE GATE HOLDS THE SENDER TOO — a refused word explains
       itself; the hall never takes what the gate would later drop */
    const v = filterComment(t, busRef.current?.id ?? "");
    if (!v.ok) { toast(filterRefusal(v.reason), "ok"); return; }
    if (Date.now() < selfMutedUntil) {
      toast("The host rested your voice — it returns shortly", "ok");
      return;
    }
    if (roomState?.slowMode && Date.now() - lastSendRef.current < 10000) {
      toast("Slow mode — one word at a time, a few breaths", "ok");
      return;
    }
    lastSendRef.current = Date.now();
    busRef.current?.send(v.text);
    /* the word also lands in the ledger — signed-in hands only; the
       guests' words ride the room and are honestly ephemeral */
    if (sessionRef.current && user && !user.guest) {
      const elapsed = joinedAtRef.current ? Math.round((Date.now() - joinedAtRef.current) / 1000) : 0;
      void persistLiveChat(sessionRef.current, v.text, elapsed);
    }
    setChatDraft("");
  };

  const fire = (k: ReactionKey) => {
    if (gate("Send your word through the room")) return;
    setPulse({ id: ++pulseId.current, k });
    firesRef.current += 1;
    busRef.current?.react(k);
  };

  /* SHARE — the native sheet when the hand takes it; the clipboard
     when it does not; the full link shown when neither is possible.
     The link carries the sharer's own code and — while the hall is
     open — the Stream ID of this exact gathering. */
  const share = async () => {
    const link = buildShareLink({ ref: myShareCode(user), streamId: roomState?.streamId });
    const text = roomState?.streamId ? `LIVE now — ${SEMINAR.title} on IBAL · ${roomState.streamId}` : `LIVE now — ${SEMINAR.title} on IBAL`;
    try {
      if (navigator.share) {
        await navigator.share({ title: SEMINAR.title, text, url: link });
        return;
      }
    } catch { /* the share was declined or could not open — the link still leaves by hand */ }
    try {
      await navigator.clipboard.writeText(link);
      toast("The link is in your hand — anyone with it watches, no account needed", "noor");
    } catch {
      toast(legacyCopy(link)
        ? "The link is in your hand — anyone with it watches, no account needed"
        : `Copy it by hand: ${link}`, "noor");
    }
  };

  /* WHATSAPP — the invite is already written when the chat opens:
     the hand only chooses who receives it */
  const shareWhatsApp = () => {
    openWhatsApp({ ref: myShareCode(user), streamId: roomState?.streamId, live: roomState?.status === "open" });
    toast("WhatsApp opens with the invite written — pick the chat and send", "noor");
  };

  const reportStream = () => {
    if (gate("Report to the host")) return;
    busRef.current?.report("stream", "A viewer reported the stream");
    toast("Sent to the host — the room stays with you", "ok");
  };

  const follow = () => {
    if (gate("Follow the host")) return;
    toggleFollow("seminar-host", hostName);
    toast(follows["seminar-host"] ? "Unfollowed — the host's evenings leave your bell" : "Following — the host's evenings ring your bell", "noor");
  };

  /* ---- the host's controls ------------------------------------------------ */

  const [mic, setMic] = useState(true);
  const [camOn, setCamOn] = useState(true);

  /* GO LIVE lives on the seminar door: it lights the rig, carries the
     opening flag, and this screen opens the hall from that flag — the
     ledger row opens with it (the join effect above). A second go-live
     function here would be a second truth. */

  const endLive = async () => {
    if (recSession) await stopRecording(true);
    stopScreenShare();
    /* the ledger closes with the hall — the seat's id is captured and
       dropped from the ref FIRST, so the leaving-host cleanup can never
       write the same evening twice; the database accumulates anyway */
    const sid = sessionRef.current;
    sessionRef.current = null;
    if (sid) {
      const minutes = joinedAtRef.current ? Math.round((Date.now() - joinedAtRef.current) / 60000) : 0;
      await markMyAttendance(sid, minutes, chatCountRef.current > 0);
      await endLiveSession(sid);
    }
    busRef.current?.end();
    rigStop();
    pubRef.current?.close();
    pubRef.current = null;
    toast("The broadcast ended — the recording is kept if it was made", "noor");
  };

  const toggleMic = () => {
    const next = !mic;
    setMic(next);
    rigSetMic(next);
    toast(next ? "Your microphone is live" : "Your microphone rests — the room still sees you", "ok");
  };

  const toggleCam = () => {
    const next = !camOn;
    setCamOn(next);
    rigSetVideo(next);
    busRef.current?.patchState({ streaming: next || rig.hasAudio });
    toast(next ? "Camera on — the hall sees you" : "Camera rests — your voice carries the room", "ok");
  };

  const switchCam = async () => {
    const ok = await rigSwitchCamera();
    toast(ok ? `The ${rig.facing === "user" ? "front" : "rear"} camera took the stage` : "The other camera could not open — this one keeps the stage", ok ? "noor" : "ok");
  };

  const shareScreen = async () => {
    if (rig.sharing) { stopScreenShare(); toast("Screen share ended — the camera returns", "ok"); return; }
    const ok = await rigShareScreen();
    toast(ok ? "Your screen is shared — the hall follows it" : "The share was declined — the camera keeps the stage", ok ? "noor" : "ok");
  };

  const stopRecording = async (silent = false) => {
    const taken = await recSession?.stop();
    setRecSession(null);
    setRecording(false);
    setRecPaused(false);
    if (taken) {
      rememberRecording("seminar", taken.key, { dur: taken.dur, title: SEMINAR.title, at: Date.now(), streamId: roomStateRef.current?.streamId });
      /* the replay climbs to its shelf — the session's own row points
         at it; a recording that stays only on this device is a replay
         this platform cannot honestly promise */
      if (sessionRef.current && user && !user.guest) {
        const sid = sessionRef.current;
        const fname = `${Date.now()}-seminar.webm`;
        void (async () => {
          const { vaultGet } = await import("@/lib/vault");
          const stored = await vaultGet(taken.key);
          if (!stored) { toast("The replay stayed local — its bytes could not be read", "live"); return; }
          const up = await uploadFile("replays", `${sid}/${fname}`, new File([stored.blob], fname, { type: stored.mime || "video/webm" }), undefined, { asGiven: true });
          if (up.ok) {
            await saveReplayPath(sid, up.path);
            toast("The replay reached its shelf — it outlives tonight", "noor");
          } else {
            toast(`The replay stayed local — ${up.error}`, "live");
          }
        })();
      } else if (!silent) {
        toast("Recording kept on this device — sign in as the host to shelf it", "ok");
      }
    } else if (!silent) toast("The recording came back empty", "ok");
  };

  const toggleRecording = async () => {
    if (recording) { await stopRecording(); return; }
    const s = rigStreamRef() ?? undefined;
    const session = await startRecording(SEMINAR.title, s);
    if (!session) { toast("Recording needs the camera or microphone open", "ok"); return; }
    setRecSession(session);
    setRecording(true);
    toast("Recording — every second is kept", "noor");
  };

  /* CAPTIONS — the host turns the writing on and off; the words ride
     the bus as caption events, and the room reads them live */
  const toggleCaptions = () => {
    if (captionsOn) {
      capRef.current?.stop();
      capRef.current = null;
      setCaptionsOn(false);
      setCaption(null);
      toast("Captions rest — the voice carries the room", "ok");
      return;
    }
    if (!speechSupported()) {
      toast("This browser does not carry live captions — Chrome or Edge on a desktop opens this door", "ok");
      return;
    }
    const h = startCaptions({
      lang: "en-US",
      onPartial: (t) => setCaption(t ? { id: "partial", text: t, partial: true } : null),
      onFinal: (t) => {
        setCaption({ id: `c-${Date.now()}`, text: t });
        busRef.current?.caption(t, "en");
      },
      onError: (m) => {
        toast(m, "ok");
        setCaptionsOn(false);
        capRef.current = null;
      },
    });
    if (h) {
      capRef.current = h;
      setCaptionsOn(true);
      toast("Captions are on — your words are written as you speak", "noor");
    }
  };

  /* ---- the room's honest states ------------------------------------------ */

  /* closed: the door answers for a direct arrival — and its listening
     is honest: after the legs settle, silence is the hall being
     quiet, never a promise the answer is still on its way */
  if (!roomOpen && roomState?.status !== "ended" && !autoOpen) {
    return (
      <ClosedRoom
        standalone={standalone}
        onDoor={() => go("seminar")}
        live={roomState?.status === "open"}
        listening={roomState === null && !legsSettled}
        silent={hostSilent}
      />
    );
  }

  const ended = roomState?.status === "ended";

  const hostChat: { id: string; who: string; name: string; text: string; mine: boolean }[] = chat.map((c) => ({
    id: c.id, who: c.who, name: c.name, text: c.deleted ? "(removed by the host)" : c.text,
    mine: c.who === busRef.current?.id,
  }));

  const chatRail = (_mobile = false) => (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1" style={{ scrollbarWidth: "none" }}>
        <AnimatePresence initial={false}>
          {chat.map((c) => {
            const mine = c.who === busRef.current?.id;
            return (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: DUR.glide, ease: EASE.rise }}
                className="flex items-start gap-2.5"
              >
                <span className="shrink-0 pt-0.5">
                  <Avatar initials={mine ? user?.initials ?? "GU" : c.name.slice(0, 2).toUpperCase()} size={24} tone={mine ? "noor" : "default"} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="mono flex items-baseline gap-2 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">
                    <span style={{ color: mine ? "var(--noor-deep)" : undefined }}>{mine ? "YOU" : c.name.toUpperCase()}</span>
                    <span>{new Date(c.at).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hour12: false })}</span>
                  </p>
                  <p className={`mt-0.5 text-[0.84rem] leading-[1.55] ${c.deleted ? "italic text-[var(--l-20)]" : "text-[var(--l-60)]"}`}>{c.deleted ? "(removed by the host)" : c.text}</p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {chat.length === 0 && (
          <p className="mono py-6 text-center text-[0.52rem] tracking-[0.16em] text-[var(--l-20)]">THE ROOM HOLDS NO WORDS YET</p>
        )}
      </div>
      {/* the composer — a guest's speaks through an account */}
      <div className="mt-2.5 flex items-center gap-2.5 border-t border-[rgba(255,255,255,0.08)] pt-2.5">
        {guest ? (
          <button
            onClick={() => gate("Speak into the room")}
            className="mono flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full text-[0.56rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--noor)]"
            style={{ background: "rgba(255,255,255,0.05)" }}
          >
            SIGN IN TO SPEAK — THE STREAM KEEPS RUNNING
          </button>
        ) : Date.now() < selfMutedUntil ? (
          <div className="mono flex min-h-[44px] w-full items-center justify-center rounded-full text-[0.54rem] tracking-[0.14em] text-[var(--warn)]" style={{ background: "rgba(216,184,120,0.08)" }}>
            THE HOST RESTED YOUR VOICE · RETURNS {new Date(selfMutedUntil).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hour12: false })}
          </div>
        ) : (
          <>
            <input
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) sendChat(); }}
              placeholder="Say salaam to the hall…"
              aria-label="Live chat"
              className="min-w-0 flex-1 bg-transparent py-2.5 text-[0.95rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
            />
            <button
              onClick={sendChat}
              disabled={!chatDraft.trim()}
              aria-label="Send to the room"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-30"
              style={{ background: chatDraft.trim() ? "var(--noor)" : "transparent" }}
            >
              <Send size={14} color={chatDraft.trim() ? "var(--s-2)" : "var(--l-20)"} />
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div
      className="relative h-[100dvh] w-full overflow-hidden bg-[var(--s-void)] lg:h-[calc(100vh-4.5rem)] lg:rounded-[var(--r-lg)]"
      style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06), 0 40px 90px -50px rgba(0,0,0,0.9)" }}
      role="application"
      aria-label={`Live broadcast — ${SEMINAR.title}`}
    >
      {/* ============ the stage — the host's real stream ============= */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${(hostView ? rig.hasVideo : !!remote) && !ended ? "opacity-100" : "opacity-0"}`}
        aria-label={hostView ? "Your camera, live to the hall" : `The host's live stream — ${hostName}`}
      />

      {/* the honest stage beneath the stream — what the hall truly holds */}
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(52% 68% at 50% 26%, rgba(239,230,209,0.10), transparent 72%), radial-gradient(40% 50% at 82% 84%, rgba(183,169,216,0.08), transparent 70%), linear-gradient(180deg, var(--s-3), var(--s-void))" }} />
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, transparent 24%, transparent 66%, rgba(0,0,0,0.72) 100%)" }} />

      {!ended && !(hostView ? rig.hasVideo : remote) && (
        <div className="absolute inset-0 z-[5] flex flex-col items-center justify-center gap-5 px-8 text-center">
          <div className="anim-breathe flex h-[84px] w-[84px] items-center justify-center rounded-full text-[1.2rem] text-[var(--l-80)]" style={{ background: "linear-gradient(180deg, var(--s-4), var(--s-2))", boxShadow: "0 0 0 1px rgba(239,230,209,0.28), 0 0 60px -8px rgba(239,230,209,0.4)" }}>
            {hostInitials}
          </div>
          <div>
            <p className="serif text-[1.2rem] text-[var(--l-100)]">{hostName}</p>
            <p className="mono mt-2 text-[0.56rem] tracking-[0.2em] text-[var(--l-40)]">
              {hostView
                ? rig.status === "starting" ? "THE CAMERA IS OPENING…" : "THE HALL IS OPEN — THE CAMERA RESTS"
                : roomState?.streaming
                  ? helloTries.current > 12 ? "THE STREAM HAS NOT FOUND YOU — RELOAD THE PAGE" : "CONNECTING — THE STREAM IS FINDING YOU"
                  : "THE HALL IS OPEN — THE HOST SPEAKS WITHOUT CAMERA"}
            </p>
          </div>
          {hostView && rig.status === "error" && rig.error && (
            <div className="flex max-w-[46ch] flex-col gap-2.5 rounded-[var(--r-sm)] p-4" style={{ boxShadow: "inset 0 0 0 1px rgba(255,107,107,0.4)", background: "rgba(0,0,0,0.55)", backdropFilter: "blur(10px)" }}>
              <p className="text-[0.82rem] leading-[1.6] text-[var(--warn)]">{rig.error}</p>
              <button
                onClick={() => { void rigStart(); }}
                className="mono w-fit rounded-full border border-[rgba(239,230,209,0.35)] px-4 py-2 text-[0.56rem] tracking-[0.14em] text-[var(--l-80)] transition-colors hover:text-[var(--l-100)]"
              >
                ASK THE CAMERA AGAIN
              </button>
            </div>
          )}
        </div>
      )}

      {/* reactions rise through the stage */}
      <ReactionLayer pulse={pulse} />

      {/* ============ the chrome ====================================== */}
      {/* top-left: the honest LIVE lamp + the clock */}
      <div className="absolute left-4 top-4 z-10 flex flex-wrap items-center gap-2 lg:left-5 lg:top-5">
        <span className="mono flex items-center gap-2.5 rounded-full px-3.5 py-2.5 text-[0.6rem] tracking-[0.16em]" style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)", color: ended ? "var(--l-40)" : "var(--live)" }}>
          <span className="h-2 w-2 rounded-full" style={{ background: ended ? "var(--l-40)" : "var(--live)", boxShadow: ended ? "none" : "0 0 10px var(--live)", animation: ended ? "none" : "breathe 2.4s ease-in-out infinite" }} aria-hidden />
          {ended ? "ENDED" : roomOpen ? `LIVE · ${mmss}` : "STANDBY"}
        </span>
        <span className="mono flex items-center gap-1.5 rounded-full px-3 py-2.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-60)]" style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)" }} aria-live="polite">
          <Eye size={11} /> {viewers}
        </span>
        <span className="mono flex items-center gap-1.5 rounded-full px-3 py-2.5 text-[0.56rem] tracking-[0.14em]" style={{ background: "rgba(0,0,0,0.4)", color: qualityColor, backdropFilter: "blur(10px)" }} aria-live="polite">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: qualityColor }} aria-hidden /> {quality}
        </span>
        <span className="hidden sm:block">
          <StreamIdChip streamId={roomState?.streamId} onToast={toast} />
        </span>
      </div>

      {/* top-right: whatsapp, share, report */}
      <div className="absolute right-4 top-4 z-10 flex items-center gap-2 lg:right-5 lg:top-5">
        <button onClick={shareWhatsApp} aria-label="Invite a friend on WhatsApp" className="mono flex h-11 items-center gap-2 rounded-full px-4 text-[0.56rem] tracking-[0.14em] transition-opacity hover:opacity-90" style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)", color: "rgba(37,211,102,0.92)" }}>
          <MessageCircle size={12} /> WHATSAPP
        </button>
        <button onClick={share} aria-label="Share the seminar" className="mono flex h-11 items-center gap-2 rounded-full px-4 text-[0.56rem] tracking-[0.14em] text-[var(--l-60)] transition-colors hover:text-[var(--l-100)]" style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)" }}>
          <Share2 size={12} /> SHARE
        </button>
        <button onClick={reportStream} aria-label="Report the stream" className="mono flex h-11 items-center gap-2 rounded-full px-4 text-[0.56rem] tracking-[0.14em] text-[var(--l-60)] transition-colors hover:text-[var(--warn)]" style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)" }}>
          <Flag size={12} /> REPORT
        </button>
        {standalone && (
          <button onClick={() => go("seminar")} aria-label="Back to the seminar page" className="mono flex h-11 items-center gap-2 rounded-full px-4 text-[0.56rem] tracking-[0.14em] text-[var(--l-60)]" style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)" }}>
            <ChevronLeft size={12} /> SEMINAR
          </button>
        )}
      </div>

      {/* the host's identity — one row, warm and plain */}
      {!ended && (
        <div className="absolute left-4 top-[64px] z-10 flex items-center gap-3 lg:left-5 lg:top-[68px]">
          <span className="flex h-11 w-11 items-center justify-center rounded-full text-[0.9rem] text-[var(--l-90)]" style={{ background: "linear-gradient(180deg, var(--s-4), var(--s-2))", boxShadow: "0 0 0 1px rgba(239,230,209,0.3), 0 0 40px -10px rgba(239,230,209,0.35)" }}>
            {hostInitials}
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-2 truncate text-[0.95rem] font-medium text-[var(--l-100)]">
              {hostName}
              <span className="mono text-[0.46rem] tracking-[0.18em] text-[var(--noor)]">HOST</span>
            </p>
            <p className="mono mt-0.5 truncate text-[0.5rem] tracking-[0.14em] text-[var(--l-40)]">{SEMINAR.title.toUpperCase()}</p>
          </div>
          <button
            onClick={follow}
            aria-pressed={!!follows["seminar-host"]}
            className="mono ml-2 flex h-10 items-center gap-1.5 rounded-full px-4 text-[0.54rem] tracking-[0.14em] transition-all active:scale-[0.97]"
            style={follows["seminar-host"]
              ? { background: "rgba(239,230,209,0.12)", color: "var(--noor)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.4)" }
              : { background: "var(--l-100)", color: "var(--s-2)" }}
          >
            <UserPlus size={11} /> {follows["seminar-host"] ? "FOLLOWING" : "FOLLOW"}
          </button>
        </div>
      )}

      {/* the test build's own honesty — a small ribbon under the host's
          name; testers deserve to know the ground is new */}
      {!ended && roomOpen && (
        <div className="absolute left-4 top-[116px] z-10 lg:left-5 lg:top-[122px]">
          <ExperimentalBanner compact />
        </div>
      )}

      {/* pinned — the room's one anchor; it climbs while the test
          build's prompt stands, and settles when it leaves */}
      {roomState?.pinned && !ended && (
        <div className={`absolute inset-x-4 z-10 ${promptGone ? "bottom-[178px]" : "bottom-[258px]"} lg:inset-x-auto lg:bottom-6 lg:left-6 lg:w-[min(430px,60%)]`}>
          <PinnedMessage by={roomState.pinned.who} text={roomState.pinned.text} tone="live" />
        </div>
      )}

      {/* ============ floating comments — the words ride the stage =====
          every word here has passed the noise gate; the layer never
          steals a tap and never covers the controls */}
      <FloatingComments comments={floatingFeed} />

      {/* the host's speech, written as it is spoken (when the host
          turned captions on) */}
      <CaptionBar caption={caption} />

      {/* ============ the bottom bar — everyone's tools =============== */}
      <div className="absolute inset-x-3 bottom-4 z-20 flex items-center justify-between gap-2 lg:inset-x-auto lg:bottom-6 lg:left-1/2 lg:-translate-x-1/2">
        <div className="glass glass--prism flex items-center gap-0.5 rounded-full px-2 py-2" style={{ boxShadow: "0 24px 50px -20px rgba(0,0,0,0.85), inset 0 0 0 1px rgba(255,255,255,0.09)" }}>
          {!ended && (
            <BarButton label="Live chat" icon={Send} onClick={() => setChatSheet(true)} className="lg:hidden" />
          )}
          {!ended && (
            <div className="hidden lg:block">
              <LiveReactButton direction="up" onReact={fire} />
            </div>
          )}
          {!ended && (
            <BarButton label="Reactions" icon={Heart} onClick={() => fire("loved")} className="lg:hidden" />
          )}
          {!ended && (
            <BarButton
              label={soundOn || hostView ? "Sound on" : "Tap for sound"}
              icon={soundOn || hostView ? Volume2 : VolumeX}
              onClick={() => { setSoundOn(true); setNeedsSound(false); }}
              className={needsSound && !hostView ? "" : "hidden lg:flex"}
              pulse={needsSound && !hostView}
            />
          )}
          {!ended && (
            <PiPControl
              onClick={() => { void pip.toggle(); }}
              pipOn={pip.pipOn}
            />
          )}
          {hostView && !ended && (
            <>
              <span className="mx-0.5 h-6 w-px bg-[rgba(255,255,255,0.08)]" aria-hidden />
              <BarButton label={mic ? "Mute microphone" : "Unmute microphone"} icon={mic ? Mic : MicOff} active={mic} onClick={toggleMic} />
              <BarButton label={camOn ? "Camera off" : "Camera on"} icon={camOn ? Camera : CameraOff} active={camOn} onClick={toggleCam} />
              <BarButton label="Switch camera" icon={RefreshCw} onClick={switchCam} />
              <BarButton label={rig.sharing ? "Stop sharing screen" : "Share your screen"} icon={MonitorUp} active={rig.sharing} onClick={shareScreen} />
              <BarButton label={captionsOn ? "Turn captions off" : "Caption your words"} icon={AudioLines} active={captionsOn} onClick={toggleCaptions} />
              <BarButton label="Host tools" icon={Shield} active={hostPanel} onClick={() => setHostPanel(true)} />
              <span className="mx-0.5 h-6 w-px bg-[rgba(255,255,255,0.08)]" aria-hidden />
              <button
                onClick={endLive}
                className="mono ml-1 flex h-11 items-center gap-2 rounded-full px-5 text-[0.56rem] tracking-[0.16em] text-[var(--live)] transition-all active:scale-[0.97]"
                style={{ background: "rgba(0,0,0,0.4)", boxShadow: "inset 0 0 0 1px rgba(226,138,118,0.4)" }}
                aria-label="End the broadcast"
              >
                <Radio size={13} /> END
              </button>
            </>
          )}
        </div>
      </div>

      {/* the stream's pop-out — the mini player carries the stream on
          engines without a PiP door */}
      <AnimatePresence>
        {pip.miniOpen && !ended && (
          <FloatingMiniVideo
            stream={hostView ? rigStreamRef() : remote}
            muted={hostView || !soundOn}
            onClose={pip.closeMini}
            label={hostView ? "Your stream, floating" : `The host's stream — ${hostName}`}
          />
        )}
      </AnimatePresence>

      {/* the early test's invitation — guests sign up, hands bring
          friends; it stands centred above the tools, clear of the
          floating words, the pinned anchor and the chat rail */}
      {!ended && roomOpen && !promptGone && (
        <div className="absolute inset-x-0 bottom-[104px] z-20 flex justify-center px-3 lg:bottom-[104px]">
          <LiveSignupPrompt
            guest={guest}
            onSignUp={() => { gate("Sign up — unlock the full hall"); }}
            onInvite={() => { void share(); }}
            onDismiss={() => setPromptGone(true)}
          />
        </div>
      )}

      {/* guests' watching is uninterrupted; speaking waits for an account */}
      <AuthSheet open={authOpen} onClose={() => setAuthOpen(false)} intent={authIntent} />

      {/* the host's drawer — moderation, health, recording */}
      {hostView && (
        <HostPanel
          open={hostPanel}
          onClose={() => setHostPanel(false)}
          chat={hostChat}
          reports={reports}
          slowMode={!!roomState?.slowMode}
          stats={pubStats}
          rig={rig}
          recording={recording}
          recPaused={recPaused}
          onRemove={(id) => {
            /* the host's own screen learns of the removal locally — the
               bus never echoes a delete back to its author */
            setChat((cs) => cs.map((c) => (c.id === id ? { ...c, deleted: true } : c)));
            busRef.current?.deleteChat(id);
          }}
          onMute={(who, name) => { busRef.current?.mute(who, 10); toast(`${name} rests their voice for ten minutes`, "noor"); }}
          onBlock={(who, name) => { busRef.current?.block(who); toast(`${name} no longer reaches this room`, "noor"); }}
          onPin={(msg) => {
            busRef.current?.patchState({ pinned: msg ? { who: msg.name, text: msg.text } : null });
            toast(msg ? "The room's anchor is set" : "The anchor lifted", "noor");
          }}
          onSlowMode={(v) => busRef.current?.patchState({ slowMode: v })}
          onToggleRecording={toggleRecording}
          onToggleRecPause={() => {
            if (!recSession) return;
            if (recPaused) { recSession.resume(); setRecPaused(false); toast("The recording resumes", "noor"); }
            else { recSession.pause(); setRecPaused(true); toast("The recording rests — the stream continues", "ok"); }
          }}
          onDismissReport={(r) => setReports((rs) => rs.filter((x) => !(x.from === r.from && x.at === r.at)))}
          toast={toast}
        />
      )}

      {/* mobile chat sheet */}
      <ImmersiveSheet open={chatSheet} onClose={() => setChatSheet(false)} label="Live chat">
        <div className="flex max-h-full min-h-0 flex-col">
          <div className="flex shrink-0 items-center justify-between px-5 pb-3 pt-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
            <span className="kicker !text-[0.54rem]">LIVE CHAT · {chat.length} WORDS</span>
            <button onClick={() => setChatSheet(false)} className="mono flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[0.54rem] tracking-[0.16em] text-[var(--l-40)] hover:text-[var(--l-100)]" aria-label="Close chat">
              <X size={13} /> CLOSE
            </button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col px-5 pb-4 pt-3">{chatRail(true)}</div>
        </div>
      </ImmersiveSheet>

      {/* desktop chat rail */}
      <div className="absolute bottom-4 right-4 top-[118px] z-10 hidden w-[330px] flex-col rounded-[var(--r-lg)] lg:flex" style={{ background: "rgba(2,2,3,0.82)", backdropFilter: "blur(18px)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06)" }}>
        <div className="flex shrink-0 items-center justify-between px-4 pb-2 pt-4">
          <span className="kicker !text-[0.54rem]">LIVE CHAT · {chat.length}</span>
          <span className="mono flex items-center gap-1.5 text-[0.5rem] tracking-[0.14em] text-[var(--l-40)]"><Users size={10} /> {viewers} WATCHING</span>
        </div>
        <div className="flex min-h-0 flex-1 flex-col px-4 pb-4">{chatRail()}</div>
      </div>

      {/* ============ the ending — the circle closes ==================== */}
      <AnimatePresence>
        {ended && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="absolute inset-0 z-30 flex items-center justify-center bg-[rgba(2,2,3,0.86)] px-6 backdrop-blur-[10px]"
          >
            <div className="w-full max-w-[440px] text-center">
              <p className="kicker !text-[0.56rem] text-[var(--l-40)]">THE GATHERING CLOSED</p>
              <h2 className="serif mt-3 text-[1.7rem] leading-[1.2] text-[var(--l-100)]">{roomState?.title ?? SEMINAR.title}</h2>
              <div className="mt-7 grid grid-cols-3 gap-3">
                <EndedStat n={Math.max(1, Math.round(elapsed / 60))} l="MINUTES TOGETHER" />
                <EndedStat n={chatCountRef.current} l="WORDS SPOKEN" />
                <EndedStat n={peakRef.current} l="HANDS AT ITS PEAK" />
              </div>
              <div className="mt-5 flex justify-center">
                <StreamIdChip streamId={roomState?.streamId} onToast={toast} />
              </div>
              <p className="mono mt-5 text-[0.54rem] leading-[1.9] tracking-[0.16em] text-[var(--l-20)]">
                THE REPLAY AND RECORDING REST WITH THE HOST · JAZĀKUM ALLĀHU KHAYRAN
              </p>
              <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <button onClick={() => go("seminar")} className="mono flex min-h-[52px] items-center justify-center rounded-full px-7 text-[0.62rem] tracking-[0.16em] text-black" style={{ background: "var(--l-100)" }}>
                  THE SEMINAR PAGE
                </button>
                <button onClick={() => go("home")} className="mono flex min-h-[52px] items-center justify-center rounded-full border border-[rgba(239,230,209,0.3)] px-7 text-[0.62rem] tracking-[0.16em] text-[var(--noor)]">
                  EXPLORE IBAL
                </button>
              </div>
              {redirectIn !== null && !redirectCanceled && (
                <div className="mt-5 flex flex-col items-center gap-2">
                  <p className="mono text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]" aria-live="polite">
                    TAKING YOU TO THE SEMINAR IN {Math.max(0, redirectIn)}s
                  </p>
                  <button
                    onClick={() => setRedirectCanceled(true)}
                    className="mono flex min-h-[36px] items-center rounded-full px-4 text-[0.52rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                    style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
                  >
                    STAY HERE
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---- the small pieces ------------------------------------------------------ */

function EndedStat({ n, l }: { n: number; l: string }) {
  return (
    <div className="glass glass--veil flex flex-col items-center rounded-[var(--r-md)] py-4">
      <span className="serif text-[1.7rem] leading-none text-[var(--noor-deep)]">{n}</span>
      <span className="mono mt-2 text-[0.46rem] leading-[1.7] tracking-[0.14em] text-[var(--l-20)]">{l}</span>
    </div>
  );
}

function BarButton({
  label, icon: Icon, onClick, active, className = "", pulse,
}: {
  label: string; icon: typeof Mic; onClick: () => void; active?: boolean; className?: string; pulse?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={`relative flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.94] ${className}`}
      style={active ? { background: "rgba(239,230,209,0.1)", color: "var(--noor)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" } : { color: "var(--l-60)" }}
    >
      {pulse && <span className="absolute inset-0 rounded-full anim-glow-pulse" style={{ background: "rgba(239,230,209,0.25)" }} aria-hidden />}
      <Icon size={16} strokeWidth={1.7} aria-hidden />
    </button>
  );
}

function ClosedRoom({ standalone, onDoor, live, listening, silent }: { standalone: boolean; onDoor: () => void; live: boolean; listening: boolean; silent?: boolean }) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="anim-breathe flex h-[84px] w-[84px] items-center justify-center rounded-full text-[1.2rem] text-[var(--l-80)]" style={{ background: "linear-gradient(180deg, var(--s-4), var(--s-2))", boxShadow: "0 0 0 1px rgba(239,230,209,0.28), 0 0 60px -8px rgba(239,230,209,0.4)" }}>
        IB
      </div>
      <div>
        <p className="kicker !text-[0.56rem] text-[var(--l-40)]">{silent ? "THE HOST'S CONNECTION FELL" : listening ? "LISTENING FOR THE HALL…" : live ? "THE HALL IS OPEN" : "THE HALL IS QUIET"}</p>
        <h2 className="serif mt-3 text-[1.5rem] text-[var(--l-100)]">{silent ? "The hall went quiet" : listening ? "The hall is answering" : live ? "The hall is open" : `The seminar opens tonight · ${SEMINAR.timeLabel.split("·")[0].trim()}`}</h2>
        <p className="mt-3 max-w-[46ch] text-[0.9rem] leading-[1.7] text-[var(--l-40)]">
          {silent
            ? "The broadcast stopped mid-evening — the room's own heartbeat tells it truly. The gathering holds its minutes; the host may open the hall again."
            : listening
              ? "A heartbeat of silence, then the room's own answer arrives."
              : "The host has not opened the room yet. The seminar page holds the evening's shape, your seat, and the moment the lamp turns red."}
        </p>
      </div>
      {standalone && (
        <button onClick={onDoor} className="mono flex min-h-[52px] items-center justify-center rounded-full px-7 text-[0.62rem] tracking-[0.16em] text-black" style={{ background: "var(--l-100)" }}>
          GO TO THE SEMINAR PAGE
        </button>
      )}
    </div>
  );
}
