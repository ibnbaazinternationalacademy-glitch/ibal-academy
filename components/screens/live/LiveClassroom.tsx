"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp, BarChart3, Camera, CheckCircle2, ChevronLeft, ChevronRight, FileText, Hand,
  LayoutPanelLeft, Mic, MicOff, MonitorPlay, MonitorUp, Pause, Play, Radio,
  Send, Shield, Sparkles, Users, VideoOff, Volume2, X,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { play as playSound } from "@/lib/audio";
import { can } from "@/lib/roles";
import { LIVE, PEOPLE } from "@/lib/data";
import { Avatar } from "@/components/ui/controls";
import type { ReactionKey } from "@/components/lumen/ReactionBar";
import { chromeMotion, ImmersiveSheet, useImmersiveChrome } from "@/components/lumen/immersive/immersive";
import { joinLive, startRecording, rememberRecording, makeStreamId, type LiveHandle, type RoomState, type BusChat, type BusQA, type BusHand, type RecSession } from "@/lib/liveBus";
import { createHostAuthority, openRoomOnLedger } from "@/lib/liveRoom";
import { openLiveSession, endLiveSession, markMyAttendance, saveReplayPath } from "@/lib/cloud";
import {
  rigStart, rigStop, rigSetMic, rigSetVideo, rigShareScreen, stopScreenShare,
  rigStreamRef, rigSnapshot, subscribeRig, startPublisher, attachSubscriber, loadTurnConfig,
  type RigState, type PublisherHandle, type SubscriberHandle,
} from "@/lib/broadcast";
import LiveNotes from "@/components/lumen/live/LiveNotes";
import LiveNoor from "@/components/lumen/live/LiveNoor";
import { LiveReactButton, ReactionLayer } from "@/components/lumen/live/LiveReactions";
import PinnedMessage from "@/components/lumen/live/PinnedMessage";
import LiveEnding from "@/components/lumen/live/LiveEnding";
import FloatingComments, { dwellMs, type DwellKey, type FloatComment } from "@/components/lumen/live/FloatingComments";
import LiveAudienceBar from "@/components/lumen/live/LiveAudienceBar";
import { aggregateCountries, countryFlag, countryName, normalizeCountry } from "@/lib/countries";
import { liveSim, SIM_EMPTY, type SimSnapshot } from "@/lib/liveSim";
import { useLinkQuality } from "@/components/lumen/live/ConnectionDot";
import { ExperimentalBanner, StreamIdChip, LiveSignupPrompt, signupPromptDismissed } from "@/components/lumen/live/StreamBadge";
import { PiPControl, FloatingMiniVideo, useStagePiP } from "@/components/lumen/live/VideoMiniPlayer";
import { filterComments, filterComment, filterRefusal } from "@/lib/chatFilter";
import HostTools, { type HostHand, type HostPoll, type StageSeat } from "@/components/lumen/live/HostTools";

/* ============================================================
   LIVE CLASSROOM — a gathering, held in light. The immersive
   form, promoted from the laboratory (experiments 06 & 07).

   The lecture is the screen. No permanent bars, no reserved
   rows: one floating pill (mobile) or desk (desktop) holds
   every panel, chrome breathes with attention, and panels
   arrive from below / the right, then leave when dismissed.
   Presentation mode clears the desk entirely.

   BORN IN /design (Lumen Laboratory v1.2 — Immersive Video
   System) · APPROVED · PROMOTED TO PRODUCTION
   ============================================================ */

type PanelKey = "chat" | "qa" | "notes" | "noor" | "people";

type ChatMsg = { id: string; who: string | null; text: string; t: string; removed?: boolean; busId?: string | null };

/* THE HONESTY LAW OF THIS ROOM: no seeded chat, no seeded stage,
   no seeded hands, no seeded polls, no invented audience counts,
   no decorative network meters. A room holds only what real hands
   put in it — the bus carries every word, every heartbeat, every
   vote, and the line's quality is measured, never guessed. An
   empty room says it is empty. */

export default function LiveClassroom({ id }: { id?: string }) {
  const { go, user, toast, setNoorOpen, setNoorSeed } = useIBAL();
  const isHost = can(user?.role, "host.live");
  const link = useLinkQuality();

  /* ---- the session this door belongs to ------------------------
     Every route into the room carries its session. The room's
     identity, its bus channel and its kept history all follow
     from it — no session is shown another session's gathering. */
  const session = id ? LIVE.find((s) => s.id === id) : undefined;
  /* every room is quiet until its own host opens it — no room
     carries a pretend history */

  const teacher = session ? PEOPLE[session.teacher] : null;

  /* ---- the real transport ----------------------------------------
     When a room is open on the bus, this room is REAL: presence is
     counted from heartbeats, words travel, the host's tools carry
     authority. Without an open room the seeded gathering plays as
     the room's kept history — and every count says so honestly. */
  const busRef = useRef<LiveHandle | null>(null);
  const [roomOpen, setRoomOpen] = useState(false);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [peers, setPeers] = useState<{ id: string; name: string; role: "host" | "audience"; cc?: string | null; avatar?: string | null }[]>([]);
  const [busChat, setBusChat] = useState<BusChat[]>([]);
  const [busQA, setBusQA] = useState<BusQA[]>([]);
  const [busHands, setBusHands] = useState<BusHand[]>([]);
  /* THE SIMULATED HALL — this device's own rehearsal crowd, never a
     real participant, never in the room's counts. Subscribed from the
     engine; every surface that shows it says SIMULATED. */
  const [sim, setSim] = useState<SimSnapshot>(SIM_EMPTY);
  /* the viewer's own floating-words preferences — kept on this device */
  const [floatOff, setFloatOff] = useState(false);
  const [dwellKey, setDwellKey] = useState<DwellKey>("standard");
  /* this hand's own photograph for the words it sends — resolved once */
  const [ownAvatar, setOwnAvatar] = useState<string | null>(null);
  const recRef = useRef<RecSession | null>(null);
  /* the evening's platform row — opened at GO LIVE, it is the shelf
     the room's kept words are written to */
  const [liveSessionId, setLiveSessionId] = useState<string | null>(null);
  /* the unmount path needs the id without a re-render — the ref mirrors
     the state the moment it opens */
  const liveSessionIdRef = useRef<string | null>(null);
  const setLiveSession = (id: string | null) => {
    liveSessionIdRef.current = id;
    setLiveSessionId(id);
  };
  /* the poll's tally lives in the rendered poll state; the mirror
     lets the heartbeat's re-announce refresh an OPEN door without
     ever wiping the votes the room has already cast */
  const pollRef = useRef<HostPoll | null>(null);
  const [recording, setRecording] = useState(false);
  const peakRef = useRef(1);
  const chatCountRef = useRef(0);
  const lastSendRef = useRef(0);
  const firesRef = useRef(0);
  /* the room's ending tells the truth: real reactions fired, real
     notes kept — the counters walk home from their panels */
  const notesCountRef = useRef(0);
  const onNotesCount = useCallback((n: number) => { notesCountRef.current = n; }, []);

  /* ---- the stream's legs ---------------------------------------------
     THE FLAW THIS ROOM CARRIED: no <video> element ever mounted here —
     the mihrab arch was an honest placeholder for a stream that had
     nowhere to attach, and the desk's camera switch moved nothing.
     The rig (lib/broadcast) is the single owner of the camera; this
     room now mounts a video element on its stage and binds it — the
     host's own rig as their self-view, the subscriber's received
     stream as a viewer's stage. */
  const [rig, setRig] = useState<RigState>(rigSnapshot);
  const [remote, setRemote] = useState<MediaStream | null>(null);
  const remoteRef = useRef<MediaStream | null>(null);
  const [pcState, setPcState] = useState<RTCPeerConnectionState | "new">("new");
  const [needsSound, setNeedsSound] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const selfVideoRef = useRef<HTMLVideoElement>(null);
  /* THE STAGE'S POP-OUT — PiP where the engine allows it, the app's
     own mini player where it does not; both carry the same stream */
  const pip = useStagePiP(videoRef);
  const pubRef = useRef<PublisherHandle | null>(null);
  const subRef = useRef<SubscriberHandle | null>(null);
  const helloTries = useRef(0);
  const roomStateRef = useRef<RoomState | null>(null);
  /* this mount lit the camera — only its owner puts it out (the rig
     is single-owner; a room never kills a stream it did not light) */
  const rigOwnerRef = useRef(false);
  /* the host arrived to open this room — pre-flight holds it: the
     camera and its preview come first, the room opens when the host
     says GO LIVE (see yourself before the hall does) */
  const [preflight, setPreflight] = useState(false);

  /* the room's own host — whoever opened it, by the bus's own id */
  const iAmRoomHost = !!roomState && roomState.hostId === busRef.current?.id;
  /* what the stage carries: my rig when this hand hosts (or waits in
     pre-flight), the received stream when this hand watches */
  const stageSelf = preflight || iAmRoomHost;
  const stageOn = stageSelf ? rig.status === "live" && rig.hasVideo && rig.videoOn : !!remote;
  /* a viewer's own camera — their seat, seen by them alone, never a
     promise the room sees it */
  const selfSeatOn = !stageSelf && rig.status === "live" && rig.hasVideo;

  useEffect(() => {
    void loadTurnConfig();
    /* THE VIEWER'S OWN FLOATING-WORDS PREFERENCES — kept on this
       device, honoured every time the room opens */
    try {
      const p = JSON.parse(localStorage.getItem("ibal.live.prefs.v1") || "{}") as { floatOff?: boolean; dwell?: DwellKey };
      if (typeof p.floatOff === "boolean") setFloatOff(p.floatOff);
      if (p.dwell === "brief" || p.dwell === "standard" || p.dwell === "patient") setDwellKey(p.dwell);
    } catch { /* first visit */ }
    /* THE SIMULATED HALL — one subscription to the engine's truth */
    const offSim = liveSim?.subscribe(setSim);
    return () => offSim?.();
  }, []);

  /* the hand's own photograph — resolved from the vault once, then
     worn on the bus's presence and on this hand's own words */
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const key = user?.avatarKey;
      if (!key) { setOwnAvatar(null); return; }
      const vault = await import("@/lib/vault");
      const u = await vault.vaultURL(key);
      if (!alive) { if (u) vault.revokeURL(u); return; }
      setOwnAvatar(u);
      busRef.current?.updateMe({ avatar: u, name: user?.name ?? "A hand", initials: user?.initials });
    };
    void load();
    return () => { alive = false; };
  }, [user?.avatarKey, user?.name, user?.initials]);

  /* the country the hand said they gather from — worn on the bus the
     moment it is said; nothing is ever inferred for a silent hand */
  useEffect(() => {
    busRef.current?.updateMe({ cc: user?.country ?? null, name: user?.name ?? "A hand", initials: user?.initials });
  }, [user?.country, user?.name, user?.initials]);

  useEffect(() => {
    /* the desk's flag — the host arrives to OPEN this room: the camera
       lights first and the room itself opens only when they say GO LIVE
       (the preview is the last honest check before the hall arrives) */
    let opening = false;
    try { opening = isHost && sessionStorage.getItem("ibal.openRoom") === "1"; } catch { /* private mode */ }
    if (opening) {
      setPreflight(true);
      if (!rigStreamRef()) {
        rigOwnerRef.current = true; /* this room lit the camera */
        void rigStart();
      }
    }
    const handle = joinLive(
      /* one bus channel per session — two gatherings never share a hall */
      session ? `live:${session.id}` : "live:open-hall",
      { name: user?.name ?? "A hand", isHost, cc: user?.country ?? null, avatar: null, initials: user?.initials },
      /* the room opens from the host's own GO LIVE, never on arrival */
      null,
      {
        onState: (s) => {
          roomStateRef.current = s;
          setRoomState(s);
          setRoomOpen(!!s && s.status === "open");
          if (s?.status === "ended") setEnding(true);
          /* the poll door crosses devices: a question the room has not
             seen opens here; a question withdrawn closes here — the
             tally itself travels on vote events, never the heartbeat */
          const incoming = s?.poll ?? null;
          if ((incoming?.q ?? null) !== (pollRef.current?.q ?? null)) {
            const next: HostPoll | null = incoming
              ? { q: incoming.q, options: incoming.options, votes: incoming.options.map(() => 0), open: true }
              : null;
            pollRef.current = next;
            setPoll(next ?? { q: "", options: [], votes: [0, 0, 0], open: false });
          }
        },
        onPresence: (list) => {
          setPeers(list);
          peakRef.current = Math.max(peakRef.current, list.length + 1);
        },
        onChat: (msg, deleted) => {
          if (deleted) {
            setBusChat((cs) => cs.map((c) => (c.id === deleted.id ? { ...c, deleted: true } : c)));
            return;
          }
          setBusChat((cs) => (cs.some((c) => c.id === msg.id) ? cs : [...cs, msg]));
          chatCountRef.current += 1;
        },
        onReaction: (r) => setPulse({ id: ++pulseId.current, k: r.key as ReactionKey }),
        onQA: (qs) => setBusQA(qs),
        onHand: (hs) => setBusHands(hs),
        onMute: ({ target, until }) => {
          /* the host's real word reaches the hand it was spoken to —
             their voice rests, the room keeps watching */
          if (target === (busRef.current?.id ?? "__none__")) {
            setSelfMutedUntil(until);
            toast("The host rested your voice for ten minutes — watching continues", "ok");
          }
        },
        onPollVote: (idx) => {
          /* a hand from another device — the bus has deduped it per
             voter; the rendered tally is the one that moves */
          setPoll((pl) => (!pl ? pl : { ...pl, votes: pl.votes.map((v, j) => (j === idx ? v + 1 : v)) }));
        },
        onSignal: (ev) => {
          /* the stream's signaling — a hello reaches the publisher, an
             offer reaches the subscriber; ICE follows its sender */
          if (ev.t === "sig-hello") { if (roomStateRef.current?.hostId === busRef.current?.id) pubRef.current?.addPeer(ev.from); return; }
          if (ev.t === "sig-answer") { pubRef.current?.accept(ev.from, ev.sdp); return; }
          if (ev.t === "sig-ice") {
            if (roomStateRef.current?.hostId && ev.from === roomStateRef.current.hostId) subRef.current?.ice(ev.from, ev.cand);
            else pubRef.current?.ice(ev.from, ev.cand);
            return;
          }
          if (ev.t === "sig-offer") subRef.current?.offer(ev.from, ev.sdp);
        },
        onRTT: (ms) => link.report(ms),
      },
    );
    busRef.current = handle;
    /* the desk's flag has served its purpose — the room now lives on the bus */
    try { sessionStorage.removeItem("ibal.openRoom"); } catch { /* private mode */ }
    /* the subscriber exists even before an offer — one may arrive any heartbeat */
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
      /* the host that leaves closes what it opened — no ghost rooms,
         no orphan cameras; a stream this room did not light survives it.
         A host unmounting mid-evening closes its own room too: the
         platform's row must not wait for the sweep to tell the truth */
      const iWasHost = !!(handle && roomStateRef.current?.status === "open" && roomStateRef.current.hostId === handle.id);
      if (iWasHost) {
        handle.end();
        /* the platform's row closes with the room; the minutes are counted
           from the room's own clock, and a recorder still running is kept
           locally — the page is going away, the shelf may not hear it in
           time, so the honest toast is not even attempted here */
        const sid = liveSessionIdRef.current;
        if (sid) {
          const started = roomStateRef.current?.startedAt ?? Date.now();
          const minutes = Math.max(1, Math.round((Date.now() - started) / 60000));
          const spoke = chatCountRef.current > 0;
          void markMyAttendance(sid, minutes, spoke);
          void endLiveSession(sid);
        }
        const rec = recRef.current;
        if (rec) {
          void rec.stop().then((taken) => {
            if (taken) rememberRecording("main-hall", taken.key, { dur: taken.dur, title: "The open hall", at: Date.now(), streamId: roomStateRef.current?.streamId });
          });
          recRef.current = null;
        }
      } else {
        /* a viewer unmounting mid-room still hands its minutes to the
           platform's own count */
        const sid = roomStateRef.current?.liveSessionId ?? undefined;
        if (roomStateRef.current?.status === "open" && sid) {
          const started = roomStateRef.current?.startedAt ?? Date.now();
          const minutes = Math.max(1, Math.round((Date.now() - started) / 60000));
          void markMyAttendance(sid, minutes, chatCountRef.current > 0);
        }
      }
      subRef.current?.close();
      pubRef.current?.close();
      pubRef.current = null;
      if (rigOwnerRef.current) rigStop();
      rigOwnerRef.current = false;
      remoteRef.current = null;
      handle?.leave();
      busRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id]);

  /* the host's honest recorder — the session becomes a replay.
     Pause and resume rest the recorder without ending the session;
     the thumbnail frame comes home with the recording. */
  const [recPaused, setRecPaused] = useState(false);
  const toggleRecording = async () => {
    if (recording) {
      /* stopping is shelving — the bytes climb to the session's own
         shelf; a recording that stays on one device is a replay this
         platform cannot honestly promise */
      await stopRecordingAndShelve(true);
    } else {
      /* the recording rides the rig's stream when the camera is live —
         never a second getUserMedia, which kills the camera the room
         is already holding (the rig's own law) */
      const session = await startRecording("The open hall", rigStreamRef() ?? undefined);
      if (!session) {
        toast("The camera and microphone stayed closed — recording needs their permission", "ok");
        return;
      }
      recRef.current = session;
      setRecording(true);
      toast("Recording — every second is being kept", "noor");
    }
  };

  /* the room breathes with attention — idle and the interface
     sinks into the dark, one touch and it returns */
  const { visible: chrome, poke } = useImmersiveChrome(4200);

  /* the host's side of the room — quiet authority, one drawer */
  const [hostOpen, setHostOpen] = useState(false);
  const [hands, setHands] = useState<HostHand[]>([]);
  const [slowMode, setSlowMode] = useState(false);
  const [poll, setPoll] = useState<HostPoll>({ q: "", options: [], votes: [0, 0, 0], open: false });
  /* THE STAGE RIDES THE ROOM'S OWN STATE — the seats every device
     sees are the seats the host's hand put there (patchState, signed
     when the ledger opened the room). No seat lives on one device. */
  const seats: StageSeat[] = roomState?.stage ?? [];
  /* the host's word that rested this voice — the composer answers it,
     the words return when the clock says so */
  const [selfMutedUntil, setSelfMutedUntil] = useState(0);
  /* the replay reached its shelf this evening — the teacher's table
     can then honestly offer it */
  const [replayShelved, setReplayShelved] = useState(false);
  /* presence is counted from real heartbeats when the room is open —
     never a random walk. A closed room shows only the truth:
     it holds whoever is actually inside — one hand, arriving. */
  const audience = roomOpen ? peers.length + 1 : 1;

  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(false);
  const [share, setShare] = useState(false);
  const [hand, setHand] = useState(false);
  /* (the door-queue banner and its ADMIT ALL are retired — this room
     has no waiting-room ladder; hands raise, the host answers, and no
     count is ever invented) */
  /* the clock follows the room's real beginning — a closed room that
     keeps a history shows the history's clock; an empty room has none */
  const [elapsed, setElapsed] = useState(roomState?.startedAt ? Math.round((Date.now() - roomState.startedAt) / 1000) : 0);
  const [panel, setPanel] = useState<PanelKey | null>(null);   /* mobile sheet */
  const [deskTab, setDeskTab] = useState<PanelKey>("chat");     /* desktop companion */
  const [deskRight, setDeskRight] = useState(true);
  const [deskLeft, setDeskLeft] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [resources, setResources] = useState(false);
  const [ending, setEnding] = useState(false);

  /* chat */
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [chatDraft, setChatDraft] = useState("");
  const chatRef = useRef<HTMLDivElement>(null);

  /* the room's whole conversation — kept history plus the living words;
     every live word carries its author's bus id so the host's moderation
     reaches the real hand, never a display name */
  const allChat = useMemo<ChatMsg[]>(() => {
    const live = busChat.map((c) => ({
      id: c.id,
      who: c.who === busRef.current?.id ? "you" : c.name,
      text: c.deleted ? "(removed by the host)" : c.text,
      t: new Date(c.at).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hour12: false }),
      removed: c.deleted,
      busId: c.who === busRef.current?.id ? null : (c.who || null),
    }));
    return [...chat, ...live];
  }, [chat, busChat]);

  /* reactions */
  const [pulse, setPulse] = useState<{ id: number; k: ReactionKey } | null>(null);
  const pulseId = useRef(0);

  /* this hand's own words sent this sitting — they float for the
     sender too, the Facebook posture; kept separate from the room's
     kept history so an old evening never rises uninvited */
  const [ownFloat, setOwnFloat] = useState<FloatComment[]>([]);

  /* THE NOISE GATE — the words that float over the stage have already
     passed it: junk, floods, links and gibberish never rise. Each word
     carries its speaker's photograph, flag and role: the host in gold,
     a seated co-host in violet, the sender's own hand marked YOU. */
  const floatingFeed = useMemo(() => {
    const stage = roomState?.stage ?? [];
    const fromBus: FloatComment[] = filterComments(busChat, 6).map((c) => ({
      id: c.id,
      name: c.name,
      text: c.text,
      at: c.at,
      mine: c.who === busRef.current?.id,
      deleted: c.deleted,
      byHost: c.byHost,
      mod: stage.some((seat) => seat.id === c.who && seat.cohost),
      avatar: c.avatar ?? null,
      initials: c.initials,
      cc: c.cc ?? null,
    }));
    const mine: FloatComment[] = ownFloat.slice(-3).map((c) => ({
      ...c,
      byHost: isHost && iAmRoomHost || undefined,
      avatar: ownAvatar,
      initials: user?.initials,
      cc: normalizeCountry(user?.country) ?? null,
    }));
    const merged = [...fromBus, ...mine].sort((a, b) => (a.at ?? 0) - (b.at ?? 0)).slice(-6);
    /* the rehearsal crowd's newest word — labelled, clearly never a
       real hand; only while the simulation is on */
    if (sim.running && sim.comment) {
      merged.push({ id: sim.comment.id, name: sim.comment.name, text: sim.comment.text, at: sim.comment.at, sim: true, cc: sim.comment.cc });
      return merged.slice(-6);
    }
    return merged;
  }, [busChat, ownFloat, roomState?.stage, ownAvatar, user, isHost, iAmRoomHost, sim.running, sim.comment]);

  /* the room's own geography — only the hands that said where they
     gather from, this hand included; never a guess for a silent one */
  const countryTally = useMemo(
    () => aggregateCountries([{ cc: user?.country ?? null }, ...peers.map((p) => ({ cc: p.cc ?? null }))]),
    [user?.country, peers],
  );

  /* the simulated crowd's geography — the same honest aggregation,
     rendered in its own amber section, never beside real numbers */
  const simTally = useMemo(
    () => (sim.running ? sim.countries.map((c) => ({ code: c.cc, name: countryName(c.cc) ?? c.cc, flag: countryFlag(c.cc), n: c.n })) : []),
    [sim.running, sim.countries],
  );
  /* the simulated crowd's rising reactions — same layer, same four
     words, only while the rehearsal crowd is on */
  useEffect(() => {
    if (!sim.running || !sim.reaction) return;
    setPulse({ id: ++pulseId.current, k: sim.reaction as ReactionKey });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim.tick]);

  /* the prompt's dismissal keeps the layout honest */
  const [promptGone, setPromptGone] = useState(() => signupPromptDismissed());

  /* (the room no longer speaks to itself — the scripted ambient pulses
     that played over a quiet stage are retired: a word rises only when
     a real hand sends it) */

  /* THE LINE'S OWN PULSE — while the room is open, its bus is asked
     every few seconds and the pong's real round trip feeds the link
     dot. A media line that admits trouble says so immediately. */
  useEffect(() => {
    if (!roomOpen) return;
    const iv = setInterval(() => busRef.current?.ping(), 4000);
    return () => clearInterval(iv);
  }, [roomOpen]);
  useEffect(() => {
    if (pcState === "failed" || pcState === "disconnected") link.report(null);
  }, [pcState, link]);

  /* a raised hand hears the host's answer — the hand carries its own
     bus id, so the device that raised it sees admit and lower */
  useEffect(() => {
    const mine = busHands.find((h) => h.who && h.who === busRef.current?.id);
    if (!mine) return;
    if (mine.state === "admitted" && hand) {
      setHand(false);
      toast("The host seated you on the stage — the room sees your name in light", "noor");
    } else if (mine.state === "lowered" && hand) {
      setHand(false);
      toast("Your hand was lowered with thanks", "ok");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busHands]);

  /* the clock — the room's real age, told in seconds */
  useEffect(() => {
    const iv = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(iv);
  }, []);

  /* ---- the rig's state, subscribed once — the room's switches follow
     the rig's truth, never a local pretense */
  useEffect(() => subscribeRig((r) => {
    setRig(r);
    if (r.status === "live") {
      setCam(r.hasVideo && r.videoOn);
      setMic(r.micOn);
      setShare(r.sharing);
    }
  }), []);

  /* ---- the publisher — born when the room's host holds a live rig.
     One RTCPeerConnection per viewer; the ask arrives as a hello. */
  useEffect(() => {
    if (!iAmRoomHost || !rigStreamRef() || pubRef.current) return;
    pubRef.current = startPublisher((ev) => busRef.current?.signal(ev));
    return () => { pubRef.current?.close(); pubRef.current = null; };
  }, [iAmRoomHost, rig.status]);

  /* the camera died and came back — every sender carries the fresh
     tracks, or the room watches a frozen lamp forever */
  useEffect(() => {
    if (iAmRoomHost && rig.status === "live") pubRef.current?.swapTracks();
  }, [iAmRoomHost, rig.status]);

  /* the room's streaming flag follows the rig — a dark camera stops
     promising a stream, a lit one resumes the promise */
  useEffect(() => {
    if (!iAmRoomHost || !roomOpen || roomState?.status === "ended") return;
    const want = rig.status === "live" && rig.hasVideo && rig.videoOn;
    if (want !== !!roomState?.streaming) busRef.current?.patchState({ streaming: want });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iAmRoomHost, roomOpen, rig.status, rig.hasVideo, rig.videoOn]);

  /* ---- a viewer asks for the stream until it flows ------------------ */
  useEffect(() => {
    if (!roomOpen || iAmRoomHost || !roomState?.streaming) return;
    const ask = () => {
      if (remoteRef.current || helloTries.current > 12) return;
      helloTries.current += 1;
      busRef.current?.signal({ t: "sig-hello", room: "", from: "" });
    };
    ask();
    const iv = setInterval(ask, 2600);
    return () => clearInterval(iv);
  }, [roomOpen, roomState?.streaming, iAmRoomHost]);

  /* ---- the stage's video element — the stream's own mount -----------
     The host sees their rig (muted — the preview is their own eye);
     a viewer sees the subscriber's stream and gets sound with one
     tap when the browser asks for it. */
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const stream = stageSelf ? rigStreamRef() : remote;
    if (!stream) { el.srcObject = null; return; }
    if (el.srcObject !== stream) el.srcObject = stream;
    if (stageSelf) {
      el.muted = true; /* the host never hears their own echo */
      el.play().catch(() => { /* preview needs no sound */ });
      return;
    }
    el.muted = false;
    el.play().catch(() => {
      el.muted = true;
      setNeedsSound(true);
      el.play().catch(() => { /* the chip below unlocks it */ });
    });
  }, [remote, stageSelf, rig.status, rig.hasVideo, preflight]);

  /* a viewer's own camera at their seat — muted, theirs alone */
  useEffect(() => {
    const el = selfVideoRef.current;
    if (!el) return;
    const stream = selfSeatOn ? rigStreamRef() : null;
    if (!stream) { el.srcObject = null; return; }
    if (el.srcObject !== stream) el.srcObject = stream;
    el.muted = true;
    el.play().catch(() => { /* the seat never speaks */ });
  }, [selfSeatOn, rig.status]);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [allChat, panel, deskTab]);

  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

  const sendChat = () => {
    const t = chatDraft.trim();
    if (!t) return;
    /* THE NOISE GATE HOLDS THE SENDER TOO — a refused word explains
       itself; the room never takes what the gate would later drop */
    const v = filterComment(t, busRef.current?.id ?? "");
    if (!v.ok) { toast(filterRefusal(v.reason), "ok"); return; }
    /* the host's resting word is real — a rested voice does not
       pretend to speak */
    if (Date.now() < selfMutedUntil) {
      toast("The host rested your voice — it returns shortly", "ok");
      return;
    }
    /* slow mode is real: the host's switch throttles this very hand */
    if (roomState?.slowMode && Date.now() - lastSendRef.current < 10000) {
      toast("Slow mode — the room speaks one word at a time. A few breaths, then yours.", "ok");
      return;
    }
    lastSendRef.current = Date.now();
    const carried = busRef.current?.send(v.text);
    if (carried === false) {
      toast("The host rested your voice — it returns shortly", "ok");
      return;
    }
    setChat((c) => [...c, { id: `me-${c.length}-${Date.now()}`, who: "you", text: v.text, t: mmss }]);
    /* the sender's own word floats for the sender too — the Facebook
       posture; kept only for this sitting, never from kept history */
    setOwnFloat((o) => [...o.slice(-3), { id: `own-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: user?.name ?? "You", text: v.text, at: Date.now(), mine: true }]);
    setChatDraft("");
  };

  const fire = (k: ReactionKey) => {
    setPulse({ id: ++pulseId.current, k });
    firesRef.current += 1;
    busRef.current?.react(k); // the word rises in every room at once
    toast(k === "amin" ? "Amīn — echoed through the room" : "Your word rose through the room", "noor");
  };

  const askNoor = () => {
    setNoorSeed("We are in the live halaqah on Arabic morphology — Form V and VI. Explain the difference between تَفَعَّلَ and تَفَاعَلَ with one fresh example I can keep.");
    setNoorOpen(true);
  };

  /* ---- the host's real switches — the rig is the single owner ---- */
  const toggleMic = () => {
    const next = !mic;
    setMic(next);
    playSound(next ? "live.mic" : "live.mic.off");
    const mine = preflight || iAmRoomHost;
    if (mine && rig.status === "live") rigSetMic(next);
    toast(next
      ? (mine ? "Your mic is live" : "Your mic rests until the host seats you on the stage")
      : "Your mic rests — the room still hears the teacher", "ok");
  };

  const toggleCam = async () => {
    const mine = preflight || iAmRoomHost;
    const next = !cam;
    if (!mine) {
      /* a seat is not a stage: the viewer's camera opens at their own
         seat, seen by them alone — never a promise the room sees it */
      setCam(next);
      if (next) {
        if (rig.status !== "live") {
          rigOwnerRef.current = true;
          const s = await rigStart();
          if (!s) { toast("The camera stayed closed — its permission was declined", "ok"); return; }
        }
        toast("Your camera is open at your seat", "ok");
      } else {
        if (rigOwnerRef.current) rigStop();
        toast("Your camera rests — your seat stays", "ok");
      }
      return;
    }
    if (!next) {
      setCam(false);
      if (rig.status === "live") rigSetVideo(false); /* the track rests; the room's streaming flag follows in its own effect */
      toast("Camera rests — your voice carries the room", "ok");
      return;
    }
    setCam(true);
    if (rig.status !== "live") {
      rigOwnerRef.current = true;
      const s = await rigStart();
      if (s) toast("Camera on — this is what the room sees", "noor");
      /* a failure speaks from the room's own honest states */
    } else {
      rigSetVideo(true);
      toast("Camera on — this is what the room sees", "noor");
    }
  };

  const toggleShare = async () => {
    if (!(preflight || iAmRoomHost)) {
      toast("The stage is the host's tonight — sharing arrives with the host's desk", "ok");
      return;
    }
    if (rig.sharing) {
      stopScreenShare();
      toast("Screen sharing ended — the camera returns", "ok");
      return;
    }
    const ok = await rigShareScreen();
    toast(ok ? "Your screen is shared with the room" : "The share was declined — the camera keeps the stage", ok ? "noor" : "ok");
  };

  /* GO LIVE — the room's truth begins here: the bus opens, the
     heartbeat carries it, and this hand becomes its host. The hall
     is born with its own Stream ID — the name that rides the state,
     the share links and the replay.

     THE LEDGER'S BLESSING: when this hand is a signed-in host, the
     platform's own row opens with the hall — the room's authority is
     minted as a key the ledger publishes, and every state, moderation
     and signaling envelope from this hand is signed from that moment
     on, so no stranger's word can end or hijack the gathering. Without
     the blessing the room still opens — honestly — on this device's
     own bus, and the host is told which of the two evenings this is. */
  const goLiveNow = () => {
    const bus = busRef.current;
    if (!bus) return;
    const title = session?.title ?? "The open hall";
    const room = session ? `live:${session.id}` : "live:open-hall";
    const streamId = makeStreamId();
    bus.open({
      title,
      host: user?.name ?? "The host",
      hostId: "",
      streamId,
      streaming: rig.status === "live" && rig.hasVideo && rig.videoOn,
      slowMode: false,
      pinned: null,
      poll: null,
    });
    setPreflight(false);
    if (!user || user.guest || !isHost) {
      toast("The hall is open on this device — the platform's own record needs a signed-in host", "ok");
      return;
    }
    void (async () => {
      const sess = await openLiveSession(title, room);
      if (!sess.ok) {
        toast(`The hall is open, but its record could not open — ${sess.error}. The gathering holds on this screen only.`, "ok");
        return;
      }
      setLiveSession(sess.sessionId);
      /* the platform's row rides the state — every viewer's attendance
         and the shelved replay point at the same truth */
      bus.patchState({ liveSessionId: sess.sessionId });
      const auth = await createHostAuthority();
      if (!auth) {
        toast("The hall is open, but this browser cannot mint the room's key — the gathering holds on this screen only.", "ok");
        return;
      }
      const seq = await openRoomOnLedger(room, title, streamId, auth.pubkeyB64, sess.sessionId);
      if (seq === null) {
        toast("The platform would not vouch for this room — the gathering holds on this device's own bus.", "ok");
        return;
      }
      bus.armHost(auth, user.id, seq);
      toast("The hall is open — the room is live", "live");
    })();
  };

  const leave = () => {
    /* pre-flight was never a room — leaving it is just walking back */
    if (preflight) { go("live"); return; }
    /* the host's ending is the room's ending — announced, not local;
       the camera this room lit goes out with it */
    if (iAmRoomHost && roomOpen) {
      busRef.current?.end();
      if (rigOwnerRef.current) rigStop();
      /* the evening's ledger closes with the room: the recording climbs
         to its shelf, the attendance lands, the platform's row ends —
         no ghost sessions, no replays stranded on one device */
      void closeTheEvening(true);
    } else if (roomOpen && roomState?.liveSessionId) {
      /* a viewer's attendance is the platform's own count of their minutes */
      const minutes = Math.max(1, Math.round(elapsed / 60));
      void markMyAttendance(roomState.liveSessionId, minutes, chatCountRef.current > 0);
    }
    setEnding(true);
  };

  /* THE EVENING'S LEDGER — stop the recorder (its bytes climb to the
     session's own shelf), record the host's attendance, and end the
     platform's row. Best-effort by design: a cloud that will not answer
     never blocks the room's own closing. */
  const closeTheEvening = async (shelve: boolean) => {
    const sid = liveSessionIdRef.current;
    if (!sid) return;
    const minutes = Math.max(1, Math.round(elapsed / 60));
    if (shelve && recRef.current) await stopRecordingAndShelve(false);
    void markMyAttendance(sid, minutes, chatCountRef.current > 0);
    void endLiveSession(sid);
  };

  /* stop the recorder and send its bytes to the replays shelf — the
     session's own row points at them; a recording that stays on one
     device is a replay the platform cannot honestly promise */
  const stopRecordingAndShelve = async (announce = true): Promise<boolean> => {
    const taken = await recRef.current?.stop();
    recRef.current = null;
    setRecording(false);
    setRecPaused(false);
    if (!taken) {
      if (announce) toast("The recording came back empty", "ok");
      return false;
    }
    rememberRecording("main-hall", taken.key, { dur: taken.dur, title: "The open hall", at: Date.now(), streamId: roomStateRef.current?.streamId });
    const sid = liveSessionIdRef.current;
    if (!sid || !user || user.guest) {
      if (announce) toast("Recording kept on this device — the platform's shelf needs a signed-in host", "ok");
      return true;
    }
    if (announce) toast("The replay is climbing to its shelf…", "noor");
    const fname = `${Date.now()}-the-open-hall.webm`;
    const { vaultGet } = await import("@/lib/vault");
    const { uploadFile } = await import("@/lib/storage");
    const stored = await vaultGet(taken.key);
    if (!stored) {
      if (announce) toast("The replay stayed local — its bytes could not be read", "live");
      return false;
    }
    const up = await uploadFile("replays", `${sid}/${fname}`, new File([stored.blob], fname, { type: stored.mime || "video/webm" }), undefined, { asGiven: true });
    if (!up.ok) {
      if (announce) toast(`The replay stayed local — ${up.error}`, "live");
      return false;
    }
    const saved = await saveReplayPath(sid, up.path);
    if (saved) setReplayShelved(true);
    if (announce) toast(saved ? "The replay reached its shelf — it outlives tonight" : "The replay reached the vault, but its shelf could not be written", saved ? "noor" : "live");
    return saved;
  };

  /* the host's shelve action — from the drawer or the desk: stop the
     recorder mid-evening and shelf what was kept so far; with no
     recorder running the answer is honest, never a promise made of glass */
  const shelveReplay = () => {
    if (!recRef.current) {
      toast("No recording is being kept — record the session and its bytes shelf themselves at the end", "ok");
      return;
    }
    void stopRecordingAndShelve(true);
  };

  const totalVotes = poll ? poll.votes.reduce((a, b) => a + b, 0) : 0;
  const [voted, setVoted] = useState<number | null>(null);

  const openPanel = (k: PanelKey) => { setPanel(k); poke(); };
  const openDesk = (k: PanelKey) => { setDeskTab(k); setDeskRight(true); poke(); };

  /* ---- shared bodies — one truth, two rooms ------------------ */

  /* the floating-words preferences — the viewer's own quiet switch
     and the breath each word is given; kept on this device */
  const setFloatPrefs = (patch: { floatOff?: boolean; dwell?: DwellKey }) => {
    if (patch.floatOff !== undefined) setFloatOff(patch.floatOff);
    if (patch.dwell !== undefined) setDwellKey(patch.dwell);
    try {
      const cur = JSON.parse(localStorage.getItem("ibal.live.prefs.v1") || "{}") as { floatOff?: boolean; dwell?: DwellKey };
      localStorage.setItem("ibal.live.prefs.v1", JSON.stringify({ ...cur, ...patch }));
    } catch { /* storage closed */ }
  };

  const chatBody = (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* FLOATING WORDS — the viewer's own say over the overlay:
          on or off, and how long each word rides the stage */}
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--l-06)] pb-2.5" role="group" aria-label="Floating words over the stage">
        <span className="mono text-[0.5rem] tracking-[0.14em] text-[var(--l-40)]">FLOATING WORDS</span>
        <span className="flex items-center gap-1.5">
          {!floatOff && ([["brief", "BRIEF"], ["standard", "STANDARD"], ["patient", "PATIENT"]] as const).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFloatPrefs({ dwell: k })}
              aria-pressed={dwellKey === k}
              className={`mono rounded-full px-2.5 py-1.5 text-[0.46rem] tracking-[0.12em] transition-colors ${dwellKey === k ? "text-[var(--noor)]" : "text-[var(--l-20)] hover:text-[var(--l-60)]"}`}
              style={dwellKey === k ? { boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)", background: "rgba(239,230,209,0.07)" } : {}}
            >
              {label}
            </button>
          ))}
          <button
            onClick={() => setFloatPrefs({ floatOff: !floatOff })}
            role="switch"
            aria-checked={!floatOff}
            aria-label="Floating words over the live stage"
            className="mono rounded-full px-2.5 py-1.5 text-[0.46rem] tracking-[0.12em] transition-colors"
            style={floatOff ? { color: "var(--l-20)", boxShadow: "inset 0 0 0 1px var(--l-06)" } : { color: "var(--ok)", boxShadow: "inset 0 0 0 1px rgba(122,175,131,0.35)" }}
          >
            {floatOff ? "RESTING" : "RIDING"}
          </button>
        </span>
      </div>
      <div ref={chatRef} className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto pr-1" style={{ scrollbarWidth: "none" }}>
        <AnimatePresence initial={false}>
          {allChat.map((c) => {
            const mine = c.who === "you";
            const noor = c.who === "noor";
            const person = c.who && c.who !== "you" && c.who !== "noor" ? PEOPLE[c.who] : null;
            return (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: DUR.glide, ease: EASE.rise }}
                className="flex items-start gap-3"
              >
                <span className="shrink-0 pt-0.5">
                  {noor ? (
                    <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ background: "rgba(183,169,216,0.12)", boxShadow: "inset 0 0 0 1px rgba(183,169,216,0.3)" }}>
                      <Sparkles size={11} color="var(--aura-violet)" />
                    </span>
                  ) : (
                    <Avatar initials={mine ? user?.initials ?? "—" : person?.initials ?? c.who?.slice(0, 2).toUpperCase() ?? "—"} size={26} tone={mine ? "noor" : "default"} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="mono flex items-baseline gap-2 text-[0.52rem] tracking-[0.14em]" style={{ color: noor ? "var(--aura-violet)" : "var(--l-20)" }}>
                    <span>{noor ? "NOOR" : mine ? "YOU" : person?.name.toUpperCase() ?? c.who?.toUpperCase()}</span>
                    <span className="text-[var(--l-20)]">{c.t}</span>
                  </p>
                  <p className={`mt-0.5 text-[0.84rem] leading-[1.62] ${noor ? "text-[var(--l-80)]" : "text-[var(--l-60)]"}`} style={noor ? { color: "rgba(226,222,244,0.9)" } : undefined}>{c.text}</p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {!allChat.length && (
          <p className="mono py-8 text-center text-[0.56rem] tracking-[0.18em] text-[var(--l-20)]">
            THE ROOM HOLDS NO WORDS YET — THE FIRST ARE YOURS
          </p>
        )}
      </div>
      {Date.now() < selfMutedUntil ? (
        <p className="mono mt-3 border-t border-[var(--l-06)] pt-3 text-center text-[0.54rem] leading-[1.9] tracking-[0.14em] text-[var(--warn)]" aria-live="polite">
          THE HOST RESTED YOUR VOICE · RETURNS {new Date(selfMutedUntil).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hour12: false })}
        </p>
      ) : (
      <div className="mt-3 flex items-center gap-2.5 border-t border-[var(--l-06)] pt-3">
        <input
          value={chatDraft}
          onChange={(e) => setChatDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) sendChat(); }}
          placeholder="Speak into the room…"
          aria-label="Room chat"
          className="min-w-0 flex-1 bg-transparent py-2 text-[1rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
        />
        <button
          onClick={sendChat}
          disabled={!chatDraft.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-30"
          style={{ background: chatDraft.trim() ? "var(--noor)" : "transparent" }}
          aria-label="Send to room"
        >
          <Send size={14} color={chatDraft.trim() ? "var(--s-2)" : "var(--l-20)"} />
        </button>
      </div>
      )}
    </div>
  );

  /* the poll rides with the queue — the room asked, the room answers.
     A room with no poll shows none — an empty question is a lie. */
  const pollCard = poll && poll.q ? (
    <div className="mb-4">
      <span className="kicker !text-[0.56rem]">POLL · OPEN TO THE ROOM</span>
      <p className="mt-3 text-[0.92rem] leading-[1.6] text-[var(--l-100)]">{poll.q}</p>
      <div className="mt-4 flex flex-col gap-2.5" role="group" aria-label="Poll options">
        {poll.options.map((opt, i) => {
          const votes = poll.votes[i];
          const pct = Math.round((votes / (totalVotes || 1)) * 100);
          return (
            <button
              key={opt}
              onClick={() => { if (voted === null) { setVoted(i); setPoll((pl) => (!pl ? pl : { ...pl, votes: pl.votes.map((v, j) => (j === i ? v + 1 : v)) })); busRef.current?.votePoll(i); toast("Your vote joined the room", "ok"); } }}
              aria-pressed={voted === i}
              className="relative min-h-[48px] overflow-hidden rounded-[var(--r-sm)] px-4 py-3 text-left"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            >
              {voted !== null && (
                <motion.span initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease: EASE.rise }} className="absolute inset-y-0 left-0" style={{ background: "rgba(239,230,209,0.10)" }} />
              )}
              <span className="relative flex items-center justify-between">
                <span className="text-[0.86rem]" style={{ color: voted === i ? "var(--noor)" : "var(--l-60)" }}>{opt}</span>
                {voted !== null && <span className="mono text-[0.6rem] text-[var(--l-40)]">{pct}%</span>}
              </span>
            </button>
          );
        })}
      </div>
      {voted !== null && <p className="mono mt-4 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">RESULTS CLOSE WHEN THE HOST LOCKS THE POLL</p>}
    </div>
  ) : (
    <div className="mb-4 flex flex-col items-center justify-center gap-3 py-6 text-center">
      <BarChart3 size={18} color="var(--l-20)" />
      <p className="mono text-[0.56rem] leading-[1.9] tracking-[0.14em] text-[var(--l-20)]">NO POLL IN THE ROOM.<br />THE HOST MAY ASK ONE FROM THE DRAWER.</p>
    </div>
  );

  const qaBody = (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" style={{ scrollbarWidth: "none" }}>
      {pollCard}
      {/* the queue is the room's own: questions raised on the bus,
          votes counted from real presence, no seeded voices */}
      <RoomQA
        questions={busQA}
        myId={busRef.current?.id ?? ""}
        elapsedLabel={mmss}
        isHost={isHost}
        onAsk={(text) => busRef.current?.ask(text)}
        onVote={(qid) => busRef.current?.voteQA(qid)}
        onAnswer={(qid, answer) => {
          /* the host's own words settle the question — the room keeps
             what was really said, never a canned record */
          busRef.current?.answerQA(qid, answer.trim() || "Settled in the room — no written record kept.");
          toast(answer.trim() ? "Your answer settled it — the room keeps your words" : "Settled — no written record was kept", "noor");
        }}
        onToast={(t, tone) => toast(t, tone)}
      />
    </div>
  );

  /* the room's own kept words — Noor's panel quotes them, never invents */
  const [notesLines, setNotesLines] = useState<{ id: string; t: number; text: string }[]>([]);
  const onNotesLines = useCallback((lines: { id: string; t: number; text: string }[]) => setNotesLines(lines), []);

  const notesBody = (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* the room's own notes — nothing is seeded; every line is written
          by a real hand while the room meets */}
      <LiveNotes notes={[]} elapsed={elapsed} height="flex-1" sessionId={liveSessionId} onToast={(t, tone) => toast(t, tone)} onCount={onNotesCount} onLines={onNotesLines} />
    </div>
  );

  const noorBody = (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Noor's keypoints are the room's own kept words — the notes the
          hands actually wrote; none are imagined on the room's behalf */}
      <LiveNoor points={notesLines.slice(-4)} elapsed={elapsed} height="flex-1" onAsk={askNoor} />
    </div>
  );

  /* the people of the room — the stage the room's state carries, the
     hands the bus actually counts, your seat. Every name here is a
     live presence; a quiet room lists the hands it truly holds */
  const peopleBody = (compact: boolean) => {
    const seatIds = new Set(seats.map((s) => s.id));
    const others = roomOpen ? peers.filter((p) => !seatIds.has(p.id)) : [];
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className={`flex min-h-0 flex-1 flex-col ${compact ? "gap-2" : "gap-2.5"} overflow-y-auto`} style={{ scrollbarWidth: "none" }}>
          {/* the stage — the room's own record, the same on every device */}
          {seats.map((p) => (
            <div key={p.id} className="flex items-center gap-3.5 rounded-[var(--r-md)] px-4 py-3" style={p.spotlight
              ? { background: "rgba(239,230,209,0.07)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.24)" }
              : { background: "rgba(255,255,255,0.05)" }}>
              <Avatar initials={p.n.slice(0, 2).toUpperCase()} size={36} tone={p.spotlight ? "noor" : "default"} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.85rem] text-[var(--l-100)]">{p.n}</p>
                <p className="mono text-[0.48rem] tracking-[0.14em] text-[var(--l-20)]">
                  {p.spotlight ? "SPOTLIT" : "ON STAGE"}{p.cohost ? " · CO-HOST" : ""}
                </p>
              </div>
              {isHost && <Shield size={13} color="var(--noor)" aria-label="Seated by the host" />}
            </div>
          ))}
          {/* the room — every name a heartbeat the bus really counted,
              each with their own photograph and, if they said it, their
              flag — never a guess for a hand that said nothing */}
          {others.map((p) => (
            <div key={p.id} className="flex items-center gap-3.5 rounded-[var(--r-md)] px-4 py-3" style={{ background: "rgba(255,255,255,0.05)" }}>
              <Avatar initials={p.name.slice(0, 2).toUpperCase()} size={36} tone="default" src={p.avatar ?? null} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.85rem] text-[var(--l-100)]">{p.name}</p>
                <p className="mono flex items-center gap-1.5 text-[0.48rem] tracking-[0.14em] text-[var(--l-20)]">
                  <span>{p.role === "host" ? "HOLDS THE DESK" : "SEATED"}</span>
                  {p.cc && <span className="flex items-center gap-0.5" title={countryName(p.cc) ?? p.cc}><span aria-label={countryName(p.cc) ?? p.cc}>{countryFlag(p.cc)}</span><span className="opacity-60">{p.cc}</span></span>}
                </p>
              </div>
              {p.role === "host" ? <Radio size={13} color="var(--live)" aria-label="The host" /> : null}
            </div>
          ))}
          {/* your seat — honest light */}
          <div className="flex items-center gap-3.5 rounded-[var(--r-md)] px-4 py-3" style={cam
            ? { background: "rgba(239,230,209,0.06)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.2)" }
            : { background: "rgba(255,255,255,0.05)" }}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
              {cam ? <Avatar initials={user?.initials ?? "—"} size={36} tone="noor" /> : <VideoOff size={14} color="var(--l-20)" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.85rem] text-[var(--l-100)]">{user?.name ?? "You"}<span className="mono ml-2 text-[0.5rem] tracking-[0.14em] text-[var(--noor-deep)]">YOU</span></p>
              <p className="mono text-[0.48rem] tracking-[0.14em] text-[var(--l-20)]">{mic ? "MIC ON" : "MUTED"} · {cam ? "CAMERA ON" : "CAMERA OFF"}</p>
            </div>
            {hand && <Hand size={13} color="var(--noor)" aria-label="Your hand is raised" />}
            {!mic && <MicOff size={13} color="var(--l-20)" aria-label="You are muted" />}
          </div>
          {!roomOpen && (
            <p className="mono py-3 text-center text-[0.5rem] leading-[1.9] tracking-[0.16em] text-[var(--l-20)]">
              THE ROOM IS QUIET — IT HOLDS ONLY YOU UNTIL ITS HOST OPENS IT
            </p>
          )}

          {/* WHERE THE ROOM GATHERS FROM — the honest geography: only
              the hands that said their country, sized by how many said
              it; a silent hand is never guessed for */}
          {countryTally.length > 0 && (
            <div className="mt-1 rounded-[var(--r-md)] px-4 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
              <p className="mono text-[0.48rem] tracking-[0.16em] text-[var(--l-40)]">WHERE THE ROOM GATHERS FROM · SAID BY THE HANDS</p>
              <div className="mt-2.5 flex flex-col gap-1.5">
                {countryTally.map((c) => (
                  <div key={c.code} className="flex items-center gap-2.5">
                    <span className="w-6 text-center text-[0.9rem]" aria-label={c.name}>{c.flag}</span>
                    <span className="mono w-7 shrink-0 text-[0.5rem] tracking-[0.1em] text-[var(--l-40)]">{c.code}</span>
                    <span className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-[rgba(255,255,255,0.05)]" role="img" aria-label={`${c.n} from ${c.name}`}>
                      <span className="block h-full rounded-full" style={{ width: `${(c.n / audience) * 100}%`, background: "var(--noor)" }} />
                    </span>
                    <span className="mono w-4 shrink-0 text-right text-[0.52rem] tabular-nums text-[var(--l-60)]">{c.n}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* THE SIMULATED HALL — the rehearsal crowd's own amber
              section, shown only while the demo is on; its people are
              labelled, its geography separate, its number never in the
              room's count above */}
          {sim.running && (
            <div className="mt-1 rounded-[var(--r-md)] px-4 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--warn)", background: "linear-gradient(180deg, rgba(217,198,155,0.06), transparent)" }}>
              <p className="mono flex items-center gap-2 text-[0.48rem] tracking-[0.16em]" style={{ color: "var(--warn)" }}>
                <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: "var(--warn)" }} aria-hidden />
                SIMULATED AUDIENCE · {sim.total} · INTERNAL DEMO — NOT REAL PARTICIPANTS
              </p>
              <div className="mt-2.5 flex flex-col gap-1.5">
                {simTally.slice(0, 10).map((c) => (
                  <div key={c.code} className="flex items-center gap-2.5">
                    <span className="w-6 text-center text-[0.9rem]" aria-label={c.name}>{c.flag}</span>
                    <span className="mono w-7 shrink-0 text-[0.5rem] tracking-[0.1em]" style={{ color: "var(--warn)" }}>{c.code}</span>
                    <span className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-[rgba(255,255,255,0.05)]" role="img" aria-label={`Simulated: ${c.n} from ${c.name}`}>
                      <span className="block h-full rounded-full" style={{ width: `${(c.n / Math.max(1, sim.total)) * 100}%`, background: "var(--warn)" }} />
                    </span>
                    <span className="mono w-6 shrink-0 text-right text-[0.52rem] tabular-nums text-[var(--l-60)]">{c.n}</span>
                  </div>
                ))}
              </div>
              <p className="mono mt-2.5 text-[0.44rem] leading-[1.8] tracking-[0.1em] text-[var(--l-20)]">
                A SAMPLE OF THE REHEARSAL CROWD · THIS DEVICE ONLY · NEVER IN ATTENDANCE, COUNTS OR THE KEPT RECORD
              </p>
              <div className="mt-2 flex flex-col gap-1.5">
                {sim.viewers.slice(0, 8).map((v) => (
                  <div key={v.id} className="flex items-center gap-3 rounded-[var(--r-sm)] px-3 py-2" style={{ background: "rgba(255,255,255,0.03)" }}>
                    <Avatar initials={v.name.slice(0, 2).toUpperCase()} size={22} tone="default" />
                    <span className="min-w-0 flex-1 truncate text-[0.76rem] text-[var(--l-60)]">{v.name}</span>
                    <span className="mono flex items-center gap-1 text-[0.44rem] tracking-[0.1em]" style={{ color: "var(--warn)" }}>{countryFlag(v.cc)} <span className="opacity-70">{v.cc}</span> SIM</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const sheetBody = (k: PanelKey) => {
    if (k === "chat") return chatBody;
    if (k === "qa") return qaBody;
    if (k === "notes") return notesBody;
    if (k === "noor") return noorBody;
    return peopleBody(false);
  };

  const sheetHead = (label: string) => (
    <div className="flex shrink-0 items-center justify-between px-5 pb-3 pt-4" style={{ borderBottom: "1px solid var(--l-06)" }}>
      <span className="kicker !text-[0.56rem]">{label}</span>
      <button onClick={() => { setPanel(null); poke(); }} className="mono flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[0.54rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]" aria-label="Close panel">
        <X size={13} /> CLOSE
      </button>
    </div>
  );

  const SHEET_LABELS: Record<PanelKey, string> = {
    chat: "ROOM CHAT",
    qa: "THE QUEUE & THE POLL",
    notes: "YOUR NOTES · STAMPED",
    noor: "NOOR · LISTENING QUIETLY",
    people: `THE ROOM · ${audience} GATHERED`,
  };

  /* ---- the room's honest identity ------------------------------
     The bus's state is the truth of who stands on the stage: the
     host who opened the room, or the gathering this room keeps.
     A room with no bus state and no kept history carries its own
     session's teacher — never another session's gathering. */
  const stage = (() => {
    const st = roomState;
    if (st) {
      const mine = st.hostId === busRef.current?.id; /* the host's own id — the room's truth */
      const name = mine ? (user?.name ?? "The host") : st.host;
      const initials = mine
        ? (user?.initials ?? name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase())
        : name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
      return {
        name,
        initials,
        title: st.title,
        sub: mine ? `HOSTING · ${st.title.toUpperCase()}` : "TEACHING · IN THE OPEN HALL",
        pinned: st.pinned,
      };
    }
    /* this session's own host, or the quiet open hall */
    const t = teacher ?? null;
    return {
      name: t?.name ?? session?.hostName ?? "The open hall",
      initials: t?.initials ?? session?.hostName?.slice(0, 2).toUpperCase() ?? "IB",
      title: session?.title ?? "The open hall",
      sub: t || session?.hostName ? `TEACHING · ${(session?.when ?? "").toUpperCase()}` : "WAITING FOR ITS HOST",
      pinned: null,
    };
  })();

  /* ---- the canvas — the lecture is the screen ---------------- */

  const canvas = (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${deskLeft && !presenting ? "lg:left-[232px]" : "left-0"} ${deskRight && !presenting ? "lg:right-[324px]" : "right-0"}`}
      /* geometry repositions instantly — layout properties are never
         animated on a container this large (the motion law) */
    >
      {/* the generative stage — same light as the laboratory */}
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(52% 68% at 50% 26%, rgba(239,230,209,0.10), transparent 72%), radial-gradient(40% 50% at 82% 84%, rgba(183,169,216,0.08), transparent 70%), linear-gradient(180deg, var(--s-3), var(--s-void))" }} />
      <div aria-hidden className="grain pointer-events-none absolute inset-0" />
      <div aria-hidden className="absolute left-[12%] top-[16%] h-[52%] w-[24%] rounded-t-full border border-[rgba(255,255,255,0.06)]" />

      {/* the stream's own mount — the host's rig as a self-view, the
          received stream as a viewer's stage. The mihrab arch beneath
          is the honest placeholder when no stream is attached, never a
          frame that pretends one is there */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${stageOn ? "opacity-100" : "opacity-0"}`}
        aria-label={stageSelf ? "Your camera, the room's stage" : `The teacher's live stream — ${stage.name}`}
      />
      {stageOn && (
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.45) 0%, transparent 22%, transparent 60%, rgba(0,0,0,0.55) 100%)" }} />
      )}

      {/* the teacher, centre stage — the bus's state is the truth:
          whoever opened the room stands here; the initials rest the
          moment a real stream owns the stage */}
      {!stageOn && (
        <div className="absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2 text-center">
          <motion.span animate={{ opacity: [0.85, 1, 0.85] }} transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }} className="block">
            <span className="mx-auto flex h-[88px] w-[88px] items-center justify-center rounded-full text-[1.3rem] font-medium text-[var(--l-80)]"
              style={{ background: "linear-gradient(180deg, var(--s-4), var(--s-2))", boxShadow: "0 0 0 1px rgba(239,230,209,0.28), 0 0 60px -8px rgba(239,230,209,0.4)" }}
              aria-hidden>
              {stage.initials}
            </span>
          </motion.span>
          <p className="serif mt-5 text-[1.35rem] text-[var(--l-100)]">{stage.name}</p>
          <p className="mono mt-2 text-[0.54rem] tracking-[0.24em] text-[var(--l-40)]">{stage.sub}</p>
          {share && <p className="mono mt-3 text-[0.56rem] tracking-[0.16em] text-[var(--warn)]">YOUR SCREEN IS SHARED WITH THE ROOM</p>}
          {roomOpen && !stageSelf && roomState?.streaming && (
            <p className="mono mt-3 text-[0.54rem] tracking-[0.16em] text-[var(--warn)]" aria-live="polite">
              {helloTries.current > 12
                ? "THE STREAM HAS NOT FOUND YOU — RELOAD THE PAGE"
                : pcState === "connected"
                  ? "CONNECTED — THE STREAM IS WARMING"
                  : "CONNECTING — THE STREAM IS FINDING YOU"}
            </p>
          )}
        </div>
      )}

      {/* the room's words rising through the stage */}
      <ReactionLayer pulse={pulse} />

      {/* floating comments — the newest words that passed the noise
          gate ride the stage; never a tap stolen, never a control
          covered. The host may lift one word off the stage; the
          viewer's own preferences (on/off, how long words stay) are
          kept in the chat panel */}
      <FloatingComments
        comments={floatingFeed}
        hidden={floatOff}
        dwell={dwellMs(dwellKey)}
        canModerate={isHost && iAmRoomHost}
        onDelete={(id) => {
          busRef.current?.deleteChat(id);
          toast("The word was lifted from the stage — the room's record follows", "ok");
        }}
      />

      {/* rec — the one permanent lamp, honest to the room's state:
          red only when the room truly breathes; a quiet lamp when
          it does not. On a desk it stands clear of the participants
          toggle at the left edge — never beneath it */}
      <span className={`absolute left-4 top-4 z-10 flex items-center gap-2.5 rounded-full px-3.5 py-2.5 lg:top-5 ${deskLeft && !presenting ? "lg:left-[248px]" : "lg:left-[92px]"}`} style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)" }}>
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{
            background: roomOpen ? "var(--live)" : "var(--l-40)",
            boxShadow: roomOpen ? "0 0 8px var(--live)" : "none",
            animation: roomOpen ? "breathe 2.4s ease-in-out infinite" : "none",
          }}
          aria-hidden
        />
        <span className="mono text-[0.54rem] tracking-[0.16em]" style={{ color: roomOpen ? "var(--live)" : "var(--l-40)", letterSpacing: "0.16em" }}>
          {roomOpen ? `LIVE · ${mmss}` : "QUIET ROOM"}
        </span>
      </span>

      {/* presentation mode — the quiet label */}
      <AnimatePresence>
        {presenting && chrome && (
          <motion.p {...chromeMotion(true)} className="mono absolute bottom-24 left-1/2 z-10 -translate-x-1/2 rounded-full px-4 py-2 text-[0.5rem] tracking-[0.2em] text-[var(--l-20)]" style={{ background: "rgba(0,0,0,0.35)" }}>
            PRESENTATION · MOVE TO RESTORE THE DESK
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );

  /* ---- the title — part of the chrome, honest to readers -----
     It sits beneath the permanent rec lamp, never over it. */

  const titleBar = (
    <motion.div {...chromeMotion(chrome)} className={`absolute left-4 top-[62px] z-10 flex min-w-0 items-center gap-3 lg:left-5 lg:top-[66px] ${deskLeft && !presenting ? "lg:left-[248px]" : ""}`}>
      <h1 className="serif max-w-[60vw] truncate text-[1.05rem] text-[var(--l-100)] lg:max-w-[34ch]">{stage.title}</h1>
    </motion.div>
  );

  /* THE LIVE AUDIENCE BAR — the room's real count told prominently,
     beneath the title: every hand a bus-counted presence, the
     countries only the ones the hands said. When the internal
     simulation rehearses a crowd, that crowd's number wears its own
     amber beside the real one — never summed, never swapped. */
  const audienceBar = (
    <motion.div
      {...chromeMotion(chrome)}
      className={`absolute left-4 top-[96px] z-10 ${deskLeft && !presenting ? "lg:left-[248px]" : "lg:left-5"}`}
    >
      <LiveAudienceBar count={audience} countries={countryTally} simTotal={sim.running ? sim.total : null} />
    </motion.div>
  );

  /* the simulated hall's banner — while the rehearsal crowd is on,
     the room says so, plainly and continuously */
  const simBanner = sim.running ? (
    <motion.div
      {...chromeMotion(chrome)}
      className={`absolute bottom-[186px] left-1/2 z-10 -translate-x-1/2 lg:bottom-[150px] ${deskRight && !presenting ? "lg:left-[calc(50%-162px)]" : ""}`}
      aria-live="polite"
    >
      <span className="mono flex items-center gap-2 rounded-full px-3.5 py-2 text-[0.5rem] tracking-[0.18em]" style={{ background: "rgba(30,26,10,0.72)", color: "var(--warn)", backdropFilter: "blur(10px)", boxShadow: "inset 0 0 0 1px var(--warn)" }}>
        <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: "var(--warn)" }} aria-hidden />
        SIMULATED AUDIENCE · {sim.total} · INTERNAL DEMO — NOT REAL PARTICIPANTS
      </span>
    </motion.div>
  ) : null;

  /* the test build's own honesty — it follows the participants panel
     the same way the rec lamp does, so no panel ever buries it */
  const expBanner = (
    <div className={`absolute left-4 top-[112px] z-10 ${deskLeft && !presenting ? "lg:left-[248px]" : "lg:left-5"}`}>
      <ExperimentalBanner compact />
    </div>
  );

  return (
    <div
      className={`relative h-[calc(100dvh-4rem)] w-full overflow-hidden bg-[var(--s-void)] rounded-none lg:h-[calc(100vh-7rem)] lg:rounded-[var(--r-lg)]`}
      style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.07), 0 40px 90px -50px rgba(0,0,0,0.9)" }}
      onPointerMove={() => { if (presenting) { setPresenting(false); poke(); } }}
      onClick={(e) => {
        const t = e.target as HTMLElement;
        if (t.closest("button, input, [role=dialog], [role=tab]")) return;
        poke();
      }}
      role="application"
      aria-label="Live classroom — the gathering, held in light"
    >
      {canvas}
      {titleBar}
      {audienceBar}
      {simBanner}
      {!preflight && expBanner}

      {/* ============ pre-flight — see yourself before the hall does = */}
      {/* Instagram's own law, held here: the camera opens, the host
          checks their light with mic/camera/share live controls, and
          the room itself opens only when they say GO LIVE. Until then
          the hall is quiet and no one is told. */}
      <AnimatePresence>
        {preflight && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex flex-col items-center justify-between gap-6 px-6 pb-7 pt-16 lg:pb-9 lg:pt-20"
            style={{ background: "linear-gradient(180deg, rgba(2,2,3,0.42) 0%, rgba(2,2,3,0.18) 38%, rgba(2,2,3,0.74) 100%)" }}
          >
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="kicker !text-[0.56rem]">THE ROOM WAITS — SEE YOURSELF FIRST</span>
              {rig.status === "starting" && (
                <p className="mono text-[0.54rem] tracking-[0.18em] text-[var(--l-40)]">THE CAMERA IS OPENING…</p>
              )}
              {rig.status === "live" && rig.hasVideo && rig.videoOn && (
                <p className="mono text-[0.54rem] tracking-[0.18em] text-[var(--ok)]">THIS IS WHAT THE ROOM WILL SEE</p>
              )}
              {rig.status === "live" && (!rig.hasVideo || !rig.videoOn) && (
                <p className="mono text-[0.54rem] tracking-[0.18em] text-[var(--l-40)]">THE CAMERA RESTS — YOUR VOICE AND WORDS CARRY THE ROOM</p>
              )}
              {rig.status === "error" && rig.error && (
                <div className="mt-2 flex max-w-[46ch] flex-col gap-2.5 rounded-[var(--r-sm)] p-4" style={{ boxShadow: "inset 0 0 0 1px rgba(255,107,107,0.4)", background: "rgba(0,0,0,0.55)", backdropFilter: "blur(10px)" }}>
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
            <div className="flex w-full max-w-[420px] flex-col items-center gap-5">
              <div className="text-center">
                <p className="serif text-[1.2rem] text-[var(--l-100)]">{session?.title ?? "The open hall"}</p>
                <p className="mono mt-2 text-[0.52rem] tracking-[0.16em] text-[var(--l-40)]">OPEN TO EVERYONE · {(user?.name ?? "THE HOST").toUpperCase()} HOLDS THE DESK</p>
              </div>
              <button
                onClick={goLiveNow}
                className="relative min-h-[52px] w-full rounded-full text-[0.9rem] font-medium text-black transition-all duration-300 hover:scale-[1.01] active:scale-[0.99]"
                style={{ background: "var(--live)", boxShadow: "0 0 40px -8px rgba(226,138,118,0.7)" }}
              >
                GO LIVE — OPEN THE HALL
              </button>
              <div className="flex items-center gap-2.5">
                <DeskButton label={mic ? "Mute microphone" : "Unmute microphone"} active={mic} onClick={toggleMic}>
                  {mic ? <Mic size={16} strokeWidth={1.7} /> : <MicOff size={16} strokeWidth={1.7} />}
                </DeskButton>
                <DeskButton label={cam ? "Camera rests" : "Camera on"} active={cam} onClick={() => { void toggleCam(); }}>
                  {cam ? <Camera size={16} strokeWidth={1.7} /> : <VideoOff size={16} strokeWidth={1.7} />}
                </DeskButton>
                <DeskButton label={share ? "Stop sharing your screen" : "Share your screen"} active={share} onClick={() => { void toggleShare(); }}>
                  <MonitorUp size={16} strokeWidth={1.7} />
                </DeskButton>
                <span className="mx-0.5 h-6 w-px bg-[rgba(255,255,255,0.12)]" aria-hidden />
                <button
                  onClick={() => { setPreflight(false); go("live"); }}
                  className="mono flex min-h-[44px] items-center rounded-full px-4 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                  style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
                >
                  NOT YET
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* sound, held back by the browser until a hand asks for it */}
      <AnimatePresence>
        {needsSound && !preflight && !stageSelf && stageOn && (
          <motion.button
            {...chromeMotion(true)}
            onClick={() => {
              const el = videoRef.current;
              if (!el) return;
              el.muted = false;
              el.play().catch(() => { el.muted = true; });
              setNeedsSound(false);
            }}
            className="mono absolute left-1/2 top-[110px] z-20 flex min-h-[40px] -translate-x-1/2 items-center gap-2 rounded-full px-4 text-[0.54rem] tracking-[0.14em] text-[var(--l-80)]"
            style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(10px)" }}
            aria-label="Turn on the room's sound"
          >
            <Volume2 size={12} /> TAP TO HEAR THE ROOM
          </motion.button>
        )}
      </AnimatePresence>

      {/* your seat's own camera — seen by you, muted; the stage stays
          the host's light, and the seat claims nothing more */}
      <AnimatePresence>
        {selfSeatOn && !preflight && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="absolute bottom-[112px] left-4 z-[15] lg:bottom-[104px] lg:left-6"
          >
            <div className="relative h-[126px] w-[224px] overflow-hidden rounded-[var(--r-md)]" style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.14), 0 18px 40px -18px rgba(0,0,0,0.9)" }}>
              <video ref={selfVideoRef} autoPlay playsInline muted className="h-full w-full object-cover" aria-label="Your camera, at your seat" />
              <span className="mono absolute bottom-2 left-2 rounded-full px-2.5 py-1 text-[0.46rem] tracking-[0.14em] text-[var(--l-80)]" style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(8px)" }}>YOUR SEAT</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============ top-right chrome — state, link, leave ======== */}
      {/* the chrome steps left of the companion panel when it stands —
          the same geometry law the canvas already holds, so LEAVE is
          never buried under a panel it outlives */}
      {!preflight && (
      <motion.div {...chromeMotion(chrome)} className={`absolute right-4 top-4 z-20 flex items-center gap-2 lg:right-5 lg:top-5 ${deskRight && !presenting ? "lg:right-[340px]" : ""}`}>
        {hand && (
          <span className="mono flex items-center gap-1.5 rounded-full px-3 py-2.5 text-[0.5rem] tracking-[0.14em]" style={{ background: "rgba(0,0,0,0.4)", color: "var(--noor)", backdropFilter: "blur(10px)" }}>
            <Hand size={11} /> YOUR HAND
          </span>
        )}
        {share && (
          <span className="mono hidden items-center gap-1.5 rounded-full px-3 py-2.5 text-[0.5rem] tracking-[0.14em] sm:flex" style={{ background: "rgba(0,0,0,0.4)", color: "var(--warn)", backdropFilter: "blur(10px)" }}>
            <MonitorUp size={11} /> SHARING
          </span>
        )}
        <span className="mono flex items-center gap-1.5 rounded-full px-3 py-2.5 text-[0.5rem] tracking-[0.14em] text-[var(--l-40)]" style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)" }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: link.quality === "steady" ? "var(--ok)" : link.quality === "recovering" ? "var(--warn)" : "var(--l-20)" }} aria-hidden /> {audience} GATHERED
        </span>
        {roomOpen && <StreamIdChip streamId={roomState?.streamId} onToast={toast} />}
        {/* the word palette — opens downward from the top edge */}
        <div className="hidden lg:block">
          <LiveReactButton direction="down" onReact={fire} />
        </div>
        {(stageOn || selfSeatOn) && (
          <PiPControl
            onClick={() => { void pip.toggle(); }}
            pipOn={pip.pipOn}
          />
        )}
        <button
          onClick={leave}
          className="mono flex h-11 items-center gap-2 rounded-full px-4 text-[0.56rem] tracking-[0.16em] text-[var(--live)] transition-all duration-300 hover:bg-[rgba(226,138,118,0.08)] active:scale-[0.97]"
          style={{ background: "rgba(0,0,0,0.4)", boxShadow: "inset 0 0 0 1px rgba(226,138,118,0.3)", backdropFilter: "blur(10px)" }}
          aria-label="Leave the room"
        >
          <Radio size={13} /> LEAVE
        </button>
      </motion.div>
      )}

      {/* ============ pinned — floats above the controls ========== */}
      <motion.div {...chromeMotion(chrome && !presenting, -8)} className="absolute inset-x-4 bottom-[126px] z-10 lg:inset-x-auto lg:bottom-[92px] lg:left-1/2 lg:-translate-x-1/2">
        {stage.pinned && <PinnedMessage by={stage.pinned.who} text={stage.pinned.text} />}
      </motion.div>

      {/* ============ MOBILE — the one pill, the sheets ============ */}
      {!preflight && (
      <motion.div {...chromeMotion(chrome, 10)} className="absolute inset-x-0 bottom-5 z-10 flex justify-center px-4 lg:hidden">
        <div className="glass glass--prism flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full px-2 py-2" style={{ boxShadow: "0 24px 50px -20px rgba(0,0,0,0.85), inset 0 0 0 1px rgba(255,255,255,0.09)", scrollbarWidth: "none" }}>
          <PillButton label="Room chat" icon={Send} active={panel === "chat"} onClick={() => openPanel("chat")} />
          <PillButton label="Questions and poll" icon={Hand} active={panel === "qa"} onClick={() => openPanel("qa")} />
          <PillButton
            label={mic ? "Mute microphone" : "Unmute microphone"}
            icon={mic ? Mic : MicOff}
            active={mic}
            onClick={() => { toggleMic(); poke(); }}
          />
          <PillButton
            label={cam ? "Camera rests" : "Camera on"}
            icon={cam ? Camera : VideoOff}
            active={cam}
            onClick={() => { void toggleCam(); poke(); }}
          />
          <PillButton label="Raise your hand" icon={Hand} active={hand} onClick={() => {
            const next = !hand;
            setHand(next);
            playSound(next ? "live.hand" : "live.mic.off");
            if (next) {
              busRef.current?.raiseHand("A question for the teacher");
              toast("Your hand is raised — the teacher sees", "noor");
            } else {
              /* lowering is real too — the room's list lets the hand go */
              const mine = busHands.find((h) => h.who === busRef.current?.id && h.state === "raised");
              if (mine) busRef.current?.setHandState(mine.id, "lowered");
              toast("Hand lowered", "noor");
            }
            poke();
          }} />
          <PillButton label="Your notes" icon={FileText} active={panel === "notes"} onClick={() => openPanel("notes")} />
          <PillButton label="Ask Noor" icon={Sparkles} active={panel === "noor"} onClick={() => openPanel("noor")} accent />
          <PillButton label="Participants" icon={Users} active={panel === "people"} onClick={() => openPanel("people")} />
          {iAmRoomHost && <PillButton label={share ? "Stop sharing your screen" : "Share your screen"} icon={MonitorUp} active={share} onClick={() => { void toggleShare(); poke(); }} />}
          {isHost && <PillButton label="Host tools" icon={Shield} active={hostOpen} onClick={() => { setHostOpen(true); poke(); }} />}
          {isHost && <PillButton label={recording ? "Recording — every second kept" : "Record the session for the replay"} icon={Radio} active={recording} onClick={() => { toggleRecording(); poke(); }} />}
          {isHost && recording && (
            <PillButton
              label={recPaused ? "Resume the recording" : "Rest the recording"}
              icon={recPaused ? Play : Pause}
              active={false}
              onClick={() => {
                if (!recRef.current) return;
                if (recPaused) { recRef.current.resume(); setRecPaused(false); toast("The recording resumes — kept from here", "noor"); }
                else { recRef.current.pause(); setRecPaused(true); toast("The recording rests — the session continues", "ok"); }
                poke();
              }}
            />
          )}
        </div>
      </motion.div>
      )}

      {/* the panels — arrive from below, leave when dismissed */}
      <ImmersiveSheet open={panel !== null} onClose={() => { setPanel(null); poke(); }} label="Classroom panel">
        {panel && (
          <div className="flex max-h-full min-h-0 flex-col">
            {sheetHead(SHEET_LABELS[panel])}
            <div className="min-h-0 flex-1 overflow-hidden px-5 pb-4 pt-3">{sheetBody(panel)}</div>
          </div>
        )}
      </ImmersiveSheet>

      {/* ============ DESKTOP — the lecture workspace ============== */}
      {/* left — the room, optional */}
      <AnimatePresence initial={false}>
        {deskLeft && !presenting && !preflight && (
          <motion.aside
            key="left"
            initial={{ opacity: 0, x: -34, filter: "blur(8px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, x: -26, filter: "blur(6px)", transition: { duration: 0.2 } }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="absolute inset-y-0 left-0 z-20 hidden w-[232px] flex-col border-r border-[rgba(255,255,255,0.06)] bg-[rgba(2,2,3,0.82)] lg:flex"
            style={{ backdropFilter: "blur(18px)" }}
            aria-label="Participants panel"
          >
            <div className="flex items-center justify-between px-4 pb-2 pt-4">
              <span className="kicker !text-[0.54rem]">THE ROOM · {audience}</span>
              <button onClick={() => { setDeskLeft(false); poke(); }} className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:bg-[rgba(255,255,255,0.07)] hover:text-[var(--l-100)]" aria-label="Collapse participants">
                <ChevronLeft size={15} />
              </button>
            </div>
            <div className="min-h-0 flex-1 px-3 pb-4">{peopleBody(true)}</div>
          </motion.aside>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {!deskLeft && chrome && !presenting && !preflight && (
          <motion.button
            {...chromeMotion(true)}
            onClick={() => { setDeskLeft(true); poke(); }}
            className="mono absolute left-0 top-4 z-10 hidden h-11 items-center gap-2 rounded-r-full bg-[rgba(0,0,0,0.4)] px-3 text-[0.52rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)] lg:flex"
            style={{ backdropFilter: "blur(10px)" }}
            aria-label="Show participants"
          >
            <Users size={13} /> <ChevronRight size={12} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* right — the companion */}
      <AnimatePresence initial={false}>
        {deskRight && !presenting && !preflight && (
          <motion.aside
            key="right"
            initial={{ opacity: 0, x: 40, filter: "blur(8px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, x: 30, filter: "blur(6px)", transition: { duration: 0.2 } }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="absolute inset-y-0 right-0 z-20 hidden w-[324px] flex-col border-l border-[rgba(255,255,255,0.06)] bg-[rgba(2,2,3,0.82)] lg:flex"
            style={{ backdropFilter: "blur(18px)" }}
            aria-label="Chat, queue, notes and Noor"
          >
            <div className="flex items-center justify-between px-4 pb-1 pt-4">
              <div className="flex items-center gap-1" role="tablist" aria-label="Companion panels">
                {([
                  { k: "chat", l: "CHAT" },
                  { k: "qa", l: "QUEUE" },
                  { k: "notes", l: "NOTES" },
                  { k: "noor", l: "NOOR" },
                ] as const).map((t) => (
                  <button
                    key={t.k}
                    role="tab"
                    aria-selected={deskTab === t.k}
                    onClick={() => { setDeskTab(t.k); poke(); }}
                    className={`mono rounded-full px-3 py-2 text-[0.54rem] tracking-[0.16em] transition-all duration-300 ${deskTab === t.k ? "text-[var(--noor)]" : "text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
                    style={deskTab === t.k ? { background: "rgba(239,230,209,0.08)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)" } : {}}
                  >
                    {t.l}
                  </button>
                ))}
              </div>
              <button onClick={() => { setDeskRight(false); poke(); }} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:bg-[rgba(255,255,255,0.07)] hover:text-[var(--l-100)]" aria-label="Collapse companion panel">
                <ChevronRight size={15} />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 pt-2">
              {deskTab === "chat" && chatBody}
              {deskTab === "qa" && qaBody}
              {deskTab === "notes" && notesBody}
              {deskTab === "noor" && noorBody}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {!deskRight && chrome && !presenting && !preflight && (
          <motion.button
            {...chromeMotion(true)}
            onClick={() => { setDeskRight(true); poke(); }}
            className="mono absolute right-0 top-4 z-10 hidden h-11 items-center gap-2 rounded-l-full bg-[rgba(0,0,0,0.4)] px-3 text-[0.52rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)] lg:flex"
            style={{ backdropFilter: "blur(10px)" }}
            aria-label="Show chat, queue, notes and Noor"
          >
            <Sparkles size={13} /> <ChevronLeft size={12} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* resources — the room's own table: only what the evening really
          holds. The materials are the room's real artifacts — its kept
          words, Noor's keypoints from those same words, and the replay
          when one has actually reached its shelf. Nothing here is a
          promise the room has not kept. */}
      <AnimatePresence>
        {resources && !presenting && (
          <ImmersiveSheet open onClose={() => setResources(false)} label="The teacher's table" side="right">
            <div className="flex max-h-full min-h-0 flex-col">
              <div className="flex shrink-0 items-center justify-between px-5 pb-3 pt-4" style={{ borderBottom: "1px solid var(--l-06)" }}>
                <span className="kicker !text-[0.56rem]">TEACHER&apos;S TABLE · THE EVENING&apos;S OWN MATERIALS</span>
                <button onClick={() => setResources(false)} aria-label="Close resources" className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--l-40)] hover:bg-[rgba(255,255,255,0.06)]"><X size={13} /></button>
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-5 py-4">
                {[
                  {
                    key: "notes",
                    open: () => { setResources(false); if (window.innerWidth < 1024) openPanel("notes"); else openDesk("notes"); },
                    t: notesLines.length > 0 ? `The room's kept words — ${notesLines.length} lines` : "The room's kept words — none written yet",
                    k: notesLines.length > 0 ? `NOTES · ${Math.floor(elapsed / 60)} MIN KEPT` : "NOTES · OPEN THE PANEL TO WRITE",
                    live: notesLines.length > 0,
                  },
                  {
                    key: "noor",
                    open: () => { setResources(false); if (window.innerWidth < 1024) openPanel("noor"); else openDesk("noor"); },
                    t: notesLines.length > 0 ? `Noor's keypoints — from the room's own words` : "Noor's keypoints — waiting for the room's first words",
                    k: notesLines.length > 0 ? "NOOR · LISTENING" : "NOOR · NOTHING TO KEEP YET",
                    live: notesLines.length > 0,
                  },
                  {
                    key: "replay",
                    open: () => { if (replayShelved) { setResources(false); go("live/replay"); } },
                    t: replayShelved ? "The replay — kept on the shelf" : recording ? "The replay — recording now, shelved when it rests" : "The replay — nothing is being kept",
                    k: replayShelved ? "REPLAY · ON THE SHELF" : recording ? "REPLAY · THE RECORDER IS RUNNING" : "REPLAY · NONE KEPT",
                    live: replayShelved,
                  },
                ].map((r) => (
                  <button key={r.key} onClick={r.open} className="rounded-[var(--r-sm)] px-4 py-3.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                    <p className="text-[0.82rem] leading-[1.5]" style={{ color: r.live ? "var(--l-80)" : "var(--l-40)" }}>{r.t}</p>
                    <p className="mono mt-1.5 text-[0.5rem] tracking-[0.16em]" style={{ color: r.live ? "var(--noor-deep)" : "var(--l-20)" }}>{r.k}</p>
                  </button>
                ))}
                <p className="mono px-1 pt-2 text-[0.5rem] leading-[1.9] tracking-[0.12em] text-[var(--l-20)]">
                  THE TABLE HOLDS ONLY WHAT THIS EVENING REALLY KEPT — NO DECK, NO BOARD, NO SUMMARY THE ROOM DID NOT WRITE
                </p>
              </div>
            </div>
          </ImmersiveSheet>
        )}
      </AnimatePresence>

      {/* bottom — the floating desk, centred on the FREE stage — the
          same geometry law the canvas holds: it never stands over a
          panel's composer, it centres in the space the panels leave */}
      {!preflight && (
      <motion.div
        {...chromeMotion(chrome && !presenting, 12)}
        className="absolute bottom-5 z-30 hidden -translate-x-1/2 lg:block"
        style={{ left: `calc(50% ${((deskLeft && !presenting ? 116 : 0) - (deskRight && !presenting ? 162 : 0)) >= 0 ? "+" : "-"} ${Math.abs((deskLeft && !presenting ? 116 : 0) - (deskRight && !presenting ? 162 : 0))}px)` }}
      >
        <div className="glass glass--prism flex items-center gap-1 rounded-full px-2.5 py-2.5" style={{ boxShadow: "0 30px 60px -24px rgba(0,0,0,0.9), inset 0 0 0 1px rgba(255,255,255,0.1)" }}>
          <DeskButton label={mic ? "Mute microphone" : "Unmute microphone"} active={mic} onClick={() => { toggleMic(); poke(); }}>
            {mic ? <Mic size={16} strokeWidth={1.7} /> : <MicOff size={16} strokeWidth={1.7} />}
          </DeskButton>
          <DeskButton label={cam ? "Camera rests" : "Camera on"} active={cam} onClick={() => { void toggleCam(); poke(); }}>
            {cam ? <Camera size={16} strokeWidth={1.7} /> : <VideoOff size={16} strokeWidth={1.7} />}
          </DeskButton>
          <DeskButton label="Raise your hand" active={hand} onClick={() => {
            const next = !hand;
            setHand(next);
            playSound(next ? "live.hand" : "live.mic.off");
            if (next) {
              busRef.current?.raiseHand("A question for the teacher");
              toast("Your hand is raised — the teacher sees", "noor");
            } else {
              /* lowering is real too — the room's list lets the hand go */
              const mine = busHands.find((h) => h.who === busRef.current?.id && h.state === "raised");
              if (mine) busRef.current?.setHandState(mine.id, "lowered");
              toast("Hand lowered", "noor");
            }
            poke();
          }}>
            <Hand size={16} strokeWidth={1.7} />
          </DeskButton>
          <DeskButton label={share ? "Stop sharing your screen" : "Share your screen"} active={share} onClick={() => { void toggleShare(); poke(); }}>
            <MonitorUp size={16} strokeWidth={1.7} />
          </DeskButton>
          <span className="mx-1 h-6 w-px bg-[var(--l-06)]" aria-hidden />
          <DeskButton label="Show participants" active={deskLeft} onClick={() => { setDeskLeft((o) => !o); poke(); }}>
            <Users size={16} strokeWidth={1.7} />
          </DeskButton>
          <DeskButton label="Room chat" active={deskRight && deskTab === "chat"} onClick={() => openDesk("chat")}>
            <Send size={16} strokeWidth={1.7} />
          </DeskButton>
          <DeskButton label="Your notes" active={deskRight && deskTab === "notes"} onClick={() => openDesk("notes")}>
            <FileText size={16} strokeWidth={1.7} />
          </DeskButton>
          <DeskButton label="The teacher's table" active={resources} onClick={() => { setResources((r) => !r); poke(); }}>
            <LayoutPanelLeft size={16} strokeWidth={1.7} />
          </DeskButton>
          {isHost && (
            <>
              <DeskButton label="Host tools" active={hostOpen} onClick={() => { setHostOpen(true); poke(); }}>
                <Shield size={16} strokeWidth={1.7} />
              </DeskButton>
              <DeskButton label={recording ? "Recording — every second kept" : "Record the session for the replay"} active={recording} onClick={() => { toggleRecording(); poke(); }}>
                <span className="relative flex items-center justify-center">
                  {recording && !recPaused && <span className="absolute h-6 w-6 rounded-full anim-glow-pulse" style={{ background: "rgba(226,138,118,0.4)" }} />}
                  <Radio size={16} strokeWidth={1.7} className="relative" />
                </span>
              </DeskButton>
              {recording && (
                <DeskButton
                  label={recPaused ? "Resume the recording" : "Rest the recording"}
                  active={recPaused}
                  onClick={() => {
                    if (!recRef.current) return;
                    if (recPaused) { recRef.current.resume(); setRecPaused(false); toast("The recording resumes — kept from here", "noor"); }
                    else { recRef.current.pause(); setRecPaused(true); toast("The recording rests — the session continues", "ok"); }
                    poke();
                  }}
                >
                  {recPaused ? <Play size={16} strokeWidth={1.7} /> : <Pause size={16} strokeWidth={1.7} />}
                </DeskButton>
              )}
            </>
          )}
          <span className="mx-1 h-6 w-px bg-[var(--l-06)]" aria-hidden />
          <DeskButton label="Presentation mode — clear the desk" active={presenting} onClick={() => { setPresenting(true); poke(); }}>
            <MonitorPlay size={16} strokeWidth={1.7} />
          </DeskButton>
        </div>
      </motion.div>
      )}

      {/* the early test's invitation — centred above the tools, clear
          of the floating words and the desk; dismissed, it leaves and
          the room keeps its geometry */}
      {!preflight && roomOpen && !ending && !promptGone && (
        <div className="absolute inset-x-0 bottom-[108px] z-20 flex justify-center px-3">
          <LiveSignupPrompt
            guest={!user || user.guest}
            onSignUp={() => { go("profile"); }}
            onInvite={() => { go("invite"); }}
            onDismiss={() => setPromptGone(true)}
          />
        </div>
      )}

      {/* the ending — the circle closes */}
      <LiveEnding
        open={ending}
        onClose={() => { setEnding(false); go("live"); }}
        title={roomState?.title ?? session?.title ?? "The gathering"}
        minutes={Math.round(elapsed / 60)}
        points={firesRef.current}
        notes={notesCountRef.current}
        onReplay={() => { setEnding(false); go("live/replay"); }}
        onToast={(t, tone) => toast(t, tone)}
      />

      {/* the stream's pop-out — the mini player carries the stream on
          engines without a PiP door */}
      <AnimatePresence>
        {pip.miniOpen && !preflight && (
          <FloatingMiniVideo
            stream={stageSelf ? rigStreamRef() : remote}
            muted={stageSelf || !stageOn}
            onClose={pip.closeMini}
            label={stageSelf ? "Your stream, floating" : `The teacher's stream — ${stage.name}`}
          />
        )}
      </AnimatePresence>

      {/* the host's drawer — the room's authority, softly held */}
      {isHost && (
        <HostTools
          open={hostOpen}
          onClose={() => setHostOpen(false)}
          audience={audience}
          recording={recording}
          onShelveReplay={shelveReplay}
          simRunning={sim.running}
          simSize={sim.total}
          onSimStart={(n) => liveSim?.start(n)}
          onSimStop={() => liveSim?.stop()}
          hands={[...hands, ...busHands.filter((h) => h.state === "raised").map((h) => ({ id: h.id, n: h.name, note: h.note, min: Math.round(elapsed / 60) }))]}
          stage={seats}
          chat={allChat.map((c) => ({ id: c.id, who: c.who, text: c.text, busId: c.busId ?? null }))}
          slowMode={slowMode}
          poll={poll}
          onToast={(t, tone) => toast(t, tone)}
          onAdmitHand={(id) => {
            /* the hand is answered on the bus (its own device is told)
               and the seat is written into the room's own state — every
               device in the room sees the same stage */
            const raised = [...busHands.map((h) => ({ id: h.id, n: h.name })), ...hands].find((x) => x.id === id);
            busRef.current?.setHandState(id, "admitted");
            setHands((hs) => hs.filter((x) => x.id !== id));
            if (raised && !seats.some((s) => s.id === id)) {
              busRef.current?.patchState({ stage: [...seats, { id: raised.id, n: raised.n }] });
            }
            toast(`${raised?.n ?? "They"} stepped onto the stage — the room's record carries them now`, "noor");
          }}
          onLowerHand={(id) => {
            setHands((hs) => hs.filter((x) => x.id !== id));
            busRef.current?.setHandState(id, "lowered");
          }}
          onSpotlight={(id) => {
            busRef.current?.patchState({ stage: seats.map((s) => ({ ...s, spotlight: s.id === id ? !s.spotlight : false })) });
            toast("The stage holds one light high", "noor");
          }}
          onPromote={(id) => {
            busRef.current?.patchState({ stage: seats.map((s) => (s.id === id ? { ...s, cohost: !s.cohost } : s)) });
            toast("They keep the door with you now", "noor");
          }}
          onMuteStage={(id) => {
            /* the real room mute — their words rest ten minutes, on
               every device, signed by the host when the ledger is open */
            busRef.current?.mute(id, 10);
            const who = seats.find((s) => s.id === id)?.n ?? "Their";
            toast(`${who} words rest ten minutes — the room hears them after`, "noor");
          }}
          onRemoveStage={(id) => {
            busRef.current?.patchState({ stage: seats.filter((s) => s.id !== id) });
            toast("Brought back to the seats — with salaam", "noor");
          }}
          onDeleteMsg={(id) => {
            setChat((cs) => cs.filter((c) => c.id !== id));
            busRef.current?.deleteChat(id); // removed in every room at once
          }}
          onMuteAuthor={(busId) => {
            /* the real moderation: the author's own bus id, the room's
               real mute — their words rest ten minutes everywhere */
            busRef.current?.mute(busId, 10);
            toast("Their words rest ten minutes — the room hears them after", "noor");
          }}
          onSlowMode={(v) => {
            setSlowMode(v);
            busRef.current?.patchState({ slowMode: v }); // the room's switch, not a toast
            toast(v ? "The room speaks one word at a time" : "The room speaks freely again", "noor");
          }}
          onLaunchPoll={(np) => {
            setPoll({ ...np, votes: np.options.map(() => 0), open: true });
            busRef.current?.patchState({ poll: { q: np.q, options: np.options, open: true } });
            toast("The room was asked", "noor");
          }}
          onClosePoll={() => {
            setPoll(null);
            busRef.current?.patchState({ poll: null });
          }}
        />
      )}
    </div>
  );
}

/* ---- the mobile pill button — 44px, a thumb's reach ---------- */

function PillButton({
  label, icon: Icon, onClick, active, accent,
}: {
  label: string; icon: typeof Mic; onClick: () => void; active?: boolean; accent?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className="flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.94]"
      style={active ? { background: "rgba(239,230,209,0.1)", color: "var(--noor)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" } : accent ? { color: "var(--noor-deep)" } : { color: "var(--l-60)" }}
    >
      <Icon size={16} strokeWidth={1.7} aria-hidden />
    </button>
  );
}

/* ---- the desk button — 44px, the desktop control ------------- */

function DeskButton({
  label, onClick, active, children,
}: {
  label: string; onClick: () => void; active?: boolean; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className="flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.94]"
      style={active ? { background: "rgba(239,230,209,0.1)", color: "var(--noor)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" } : { color: "var(--l-60)" }}
    >
      {children}
    </button>
  );
}

/* ---- the room's question queue — real hands, raised on the bus.
   Every question arrived from a person actually in the room; the
   vote count is the number of real presence ids behind it; the
   host settles them in order of need. When the room is quiet,
   the queue says so instead of inventing voices. ---- */

function RoomQA({
  questions, myId, elapsedLabel, isHost, onAsk, onVote, onAnswer, onToast,
}: {
  questions: BusQA[];
  myId: string;
  elapsedLabel?: string;
  isHost: boolean;
  onAsk: (text: string) => void;
  onVote: (id: string) => void;
  onAnswer: (id: string, answer: string) => void;
  onToast?: (text: string, tone?: "ok" | "noor" | "live") => void;
}) {
  const [draft, setDraft] = useState("");
  const [focus, setFocus] = useState(false);
  /* the question the host is answering, and the answer they are
     writing — the record keeps the real words, never a canned line */
  const [answering, setAnswering] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState("");

  const open = useMemo(
    () => questions.filter((q) => !q.answer).sort((a, b) => b.votes.length - a.votes.length),
    [questions]
  );
  const settled = useMemo(() => questions.filter((q) => q.answer), [questions]);

  const submit = () => {
    const t = draft.trim();
    if (!t) return;
    onAsk(t);
    setDraft("");
    onToast?.("Your question joined the queue", "noor");
  };

  const settle = (qid: string) => {
    onAnswer(qid, answerDraft);
    setAnswering(null);
    setAnswerDraft("");
  };

  return (
    <div className="flex min-h-0 flex-col">
      {/* composer */}
      <div
        className="rounded-[var(--r-md)] px-4 pt-3.5 pb-3 transition-all duration-300"
        style={{ boxShadow: focus ? "inset 0 0 0 1px rgba(239,230,209,0.35), 0 0 26px -10px rgba(239,230,209,0.25)" : "inset 0 0 0 1px var(--l-06)" }}
      >
        <div className="flex items-center gap-2.5">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) submit(); }}
            placeholder="Ask the room…"
            aria-label="Ask a question"
            className="min-w-0 flex-1 bg-transparent text-[0.92rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
          />
          <button
            onClick={submit}
            disabled={!draft.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-30"
            style={{ background: draft.trim() ? "var(--noor)" : "transparent" }}
            aria-label="Send question"
          >
            <Send size={14} color={draft.trim() ? "var(--s-2)" : "var(--l-20)"} />
          </button>
        </div>
        {elapsedLabel && <p className="mono mt-2 text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">STAMPED {elapsedLabel}</p>}
      </div>

      {/* queue — ordered by need, counted from real presence */}
      <div className="mt-4 flex flex-col gap-2.5">
        <span className="kicker !text-[0.56rem]">THE QUEUE · BY NEED, NOT NOISE</span>
        <AnimatePresence initial={false}>
          {open.map((q) => {
            const mine = !!myId && q.votes.includes(myId);
            return (
              <motion.div
                key={q.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.2 } }}
                transition={{ duration: DUR.glide, ease: EASE.rise }}
                className="flex items-start gap-3 rounded-[var(--r-md)] px-4 py-3.5"
                style={{ boxShadow: "inset 0 0 0 1px var(--l-06)", background: mine ? "rgba(239,230,209,0.04)" : undefined }}
              >
                <button
                  onClick={() => onVote(q.id)}
                  aria-label={mine ? "Remove your vote" : "I need this answered too"}
                  aria-pressed={mine}
                  className="flex w-10 shrink-0 flex-col items-center gap-0.5 rounded-[var(--r-sm)] py-1.5 transition-all active:scale-90"
                  style={{ background: mine ? "rgba(239,230,209,0.10)" : "rgba(255,255,255,0.03)", boxShadow: mine ? "inset 0 0 0 1px rgba(239,230,209,0.3)" : "inset 0 0 0 1px rgba(255,255,255,0.05)" }}
                >
                  <motion.span animate={mine ? { y: [-3, 0] } : { y: 0 }} transition={{ duration: 0.3, ease: EASE.rise }}>
                    <ArrowUp size={13} color={mine ? "var(--noor)" : "var(--l-40)"} />
                  </motion.span>
                  <span className="mono text-[0.6rem]" style={{ color: mine ? "var(--noor)" : "var(--l-40)" }}>{q.votes.length}</span>
                </button>
                <div className="min-w-0 flex-1">
                  <p className="mono text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">{q.name.toUpperCase()}</p>
                  <p className="mt-1.5 text-[0.86rem] leading-[1.65] text-[var(--l-80)]">{q.text}</p>
                  {isHost && (
                    answering === q.id ? (
                      <div className="mt-2.5 flex flex-col gap-2 rounded-[var(--r-sm)] p-3" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.22)" }}>
                        <input
                          autoFocus
                          value={answerDraft}
                          onChange={(e) => setAnswerDraft(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) settle(q.id); }}
                          placeholder="Write the answer the room will keep…"
                          aria-label={`Your answer to ${q.name}'s question`}
                          className="w-full bg-transparent text-[0.86rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => { setAnswering(null); setAnswerDraft(""); }} className="mono min-h-[32px] rounded-full px-3 text-[0.52rem] tracking-[0.14em] text-[var(--l-40)] hover:text-[var(--l-80)]">
                            KEEP IT OPEN
                          </button>
                          <button onClick={() => settle(q.id)} className="mono flex min-h-[32px] items-center gap-1.5 rounded-full px-3.5 text-[0.54rem] tracking-[0.14em] text-[var(--ok)]" style={{ boxShadow: "inset 0 0 0 1px rgba(157,184,162,0.35)" }}>
                            <CheckCircle2 size={12} /> SETTLE IT
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setAnswering(q.id)}
                        className="mono mt-2.5 flex min-h-[30px] items-center gap-1.5 text-[0.54rem] tracking-[0.16em] text-[var(--ok)] transition-opacity hover:opacity-80"
                      >
                        <CheckCircle2 size={12} /> ANSWER &amp; SETTLE
                      </button>
                    )
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {open.length === 0 && (
          <p className="py-6 text-center text-[0.84rem] leading-[1.7] text-[var(--l-40)]">
            Questions gather here as the room raises them.
          </p>
        )}
      </div>

      {/* settled — the host's answers, kept */}
      {settled.length > 0 && (
        <div className="mt-5 flex flex-col gap-2.5">
          <span className="kicker !text-[0.56rem]">SETTLED</span>
          {settled.map((q) => (
            <div key={q.id} className="rounded-[var(--r-md)] px-4 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-03)", opacity: 0.75 }}>
              <p className="text-[0.82rem] leading-[1.6] text-[var(--l-40)] line-through decoration-[rgba(255,255,255,0.15)]">{q.text}</p>
              <p className="mt-2 text-[0.8rem] leading-[1.6] text-[var(--l-60)]">
                <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--noor-deep)]">{(q.answeredBy ?? "The host").toUpperCase()} · </span>
                {q.answer}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
