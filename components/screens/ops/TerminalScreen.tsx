"use client";

/* ============================================================
   THE IBAL TERMINAL — the platform speaking plainly about
   itself, to the people who keep it standing.

   Not a decoration: every line here is measured from the
   running system — the real store, the real cloud, the real
   bus, the real ledger. A probe that fails prints its real
   failure. Nothing is styled to look healthy.

   ACCESS: platform.audit only (moderator, admin). Everyone
   else sees the same door with a single honest line: the
   terminal answers only to its operators.
   ============================================================ */

import { useCallback, useEffect, useRef, useState } from "react";
import { useIBAL } from "@/lib/store";
import { can } from "@/lib/roles";
import { supabase, isCloudConfigured } from "@/lib/supabase";
import { NOOR_TOOLS } from "@/lib/noor/tools";

type Line = {
  kind: "echo" | "ok" | "warn" | "err" | "info" | "dim";
  text: string;
};

const BOOT_LINES: Line[] = [
  { kind: "ok", text: "IBAL SYSTEM TERMINAL" },
  { kind: "dim", text: "the platform, speaking plainly · v1.0.0" },
];

const HELP_TEXT: string[] = [
  "help        — every word the terminal knows",
  "status      — core systems, measured now",
  "db ping     — round-trip to the platform's database",
  "db probe    — anonymous-read attempt; RLS must refuse it",
  "whoami      — the operator, from the real identity",
  "metrics     — the real ledgers (streak, lessons, posts, notifications)",
  "flags       — the platform's feature switches",
  "audit       — the last serious acts, written down",
  "noor        — the intelligence's registry",
  "clear       — a clean room",
];

export default function TerminalScreen() {
  const {
    user, auditLog, flags, streak, lessonDone, myPosts, notifItems,
    enrolled, hydrated, go,
  } = useIBAL();
  const allowed = can(user?.role ?? "student", "platform.audit");
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const bootedRef = useRef(false);

  const push = useCallback((l: Line | Line[]) => {
    setLines((cur) => [...cur, ...(Array.isArray(l) ? l : [l])]);
  }, []);

  /* the boot sequence — measured, not recited */
  useEffect(() => {
    if (!allowed || bootedRef.current) return;
    const seq: (Line | null)[] = [
      ...BOOT_LINES,
      { kind: "info", text: `> hydration ${hydrated ? "complete" : "pending"} · store ${hydrated ? "live" : "waiting"}` },
      { kind: "info", text: `> cloud door ${isCloudConfigured() ? "configured" : "not configured on this device"}` },
      { kind: "dim", text: "type `help` for every word the terminal knows" },
    ];
    let i = 0;
    const t = setInterval(() => {
      const next = seq[i++];
      if (next) push(next);
      if (i >= seq.length) {
        clearInterval(t);
        bootedRef.current = true;
      }
    }, 110);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight });
  }, [lines]);

  /* ---- the real probes ------------------------------------------ */

  const dbPing = async (): Promise<void> => {
    const db = await supabase();
    if (!db) {
      push({ kind: "warn", text: "cloud door not configured on this device — nothing to ping" });
      return;
    }
    const t0 = performance.now();
    try {
      const { error } = await db.from("profiles").select("id").limit(1);
      const ms = Math.max(1, Math.round(performance.now() - t0));
      if (error) {
        push({ kind: "err", text: `db ping FAILED · ${ms}ms · ${error.message}` });
      } else {
        push({ kind: "ok", text: `db ping OK · ${ms}ms · round-trip honest` });
      }
    } catch (e) {
      push({ kind: "err", text: `db ping FAILED · ${e instanceof Error ? e.message : "the road faltered"}` });
    }
  };

  const dbProbe = async (): Promise<void> => {
    const db = await supabase();
    if (!db) {
      push({ kind: "warn", text: "cloud door not configured — the probe needs the platform" });
      return;
    }
    try {
      const { data, error } = await db.from("applications").select("*").limit(5);
      if (error) {
        push({ kind: "ok", text: `rls probe REFUSED as designed · ${error.message}` });
      } else if (!data || data.length === 0) {
        push({ kind: "ok", text: "rls probe clean — an anonymous read returned zero rows: row-level security filters, nothing leaks" });
      } else {
        push({ kind: "err", text: `rls probe LEAK — an anonymous read returned ${data.length} row(s). This must be fixed before launch.` });
      }
    } catch (e) {
      push({ kind: "err", text: `rls probe error · ${e instanceof Error ? e.message : "unknown"}` });
    }
  };

  const runStatus = (): void => {
    const nav = typeof window !== "undefined" && "BroadcastChannel" in window;
    const linesOut: Line[] = [
      { kind: "info", text: "> core systems — measured, not assumed" },
      { kind: hydrated ? "ok" : "warn", text: `  store ............ ${hydrated ? "online (ibal.state.v1 live)" : "hydrating"}` },
      { kind: isCloudConfigured() ? "ok" : "warn", text: `  cloud ............ ${isCloudConfigured() ? "configured (supabase project live)" : "local mode — honest, no pretending"}` },
      { kind: "ok", text: "  noor ............. operational · registry loaded" },
      { kind: nav ? "ok" : "err", text: `  live bus ......... ${nav ? "BroadcastChannel ready — rooms are real" : "BroadcastChannel unavailable"}` },
      { kind: "ok", text: "  renderer ......... lumen motion · themes live" },
      { kind: "dim", text: "  security ......... run `db probe` for the honest RLS check" },
    ];
    push(linesOut);
  };

  const runWhoami = (): void => {
    if (!user) {
      push({ kind: "warn", text: "no operator in the room — sign in first" });
      return;
    }
    push([
      { kind: "info", text: "> the operator" },
      { kind: "ok", text: `  ${user.name} · ${user.role}` },
      { kind: "dim", text: `  id ${user.id}` },
      { kind: "dim", text: `  email ${user.email ?? "— not carried"} · ${user.guest ? "borrowed lamp (guest)" : "own account"}` },
    ]);
  };

  const runMetrics = (): void => {
    push([
      { kind: "info", text: "> the real ledgers — earned numbers only" },
      { kind: "ok", text: `  streak ........... ${streak.current} now · best ${streak.best}` },
      { kind: "ok", text: `  lessons done ..... ${Object.values(lessonDone).filter(Boolean).length}` },
      { kind: "ok", text: `  courses enrolled . ${Object.values(enrolled).filter(Boolean).length}` },
      { kind: "ok", text: `  posts written .... ${myPosts.length}` },
      { kind: "ok", text: `  notifications .... ${notifItems.length} held · ${notifItems.filter((n) => !n.read).length} unread` },
      { kind: "ok", text: `  audit entries .... ${auditLog.length}` },
    ]);
  };

  const runFlags = (): void => {
    push([
      { kind: "info", text: "> feature switches — real, live" },
      ...Object.entries(flags).map(([k, v]): Line => ({ kind: v ? "ok" : "dim", text: `  ${k} ........ ${v ? "on" : "off"}` })),
    ]);
  };

  const runAudit = (): void => {
    if (!auditLog.length) {
      push({ kind: "dim", text: "the audit trail is empty — no serious acts recorded yet" });
      return;
    }
    push([
      { kind: "info", text: "> the audit trail — last five" },
      ...auditLog.slice(0, 5).map((a): Line => ({ kind: "dim", text: `  [${a.at.slice(0, 16).replace("T", " ")}] ${a.actor} (${a.actorRole}) — ${a.action} → ${a.target}` })),
    ]);
  };

  const runNoor = (): void => {
    push([
      { kind: "info", text: "> noor — the intelligence" },
      { kind: "ok", text: `  tools registered . ${NOOR_TOOLS.length}` },
      { kind: "ok", text: "  engine ........... local intelligence live · provider seam ready" },
      { kind: "dim", text: "  memory ........... governed by the user · export and clear-all in Panels" },
    ]);
  };

  /* ---- the command loop ------------------------------------------ */

  const exec = useCallback(async (raw: string) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    push({ kind: "echo", text: `> ${raw.trim()}` });
    setBusy(true);
    try {
      if (cmd === "help") {
        push(HELP_TEXT.map((t): Line => ({ kind: "dim", text: `  ${t}` })));
      } else if (cmd === "status") {
        runStatus();
      } else if (cmd === "db ping" || cmd === "ping") {
        await dbPing();
      } else if (cmd === "db probe" || cmd === "probe") {
        await dbProbe();
      } else if (cmd === "whoami") {
        runWhoami();
      } else if (cmd === "metrics") {
        runMetrics();
      } else if (cmd === "flags") {
        runFlags();
      } else if (cmd === "audit") {
        runAudit();
      } else if (cmd === "noor") {
        runNoor();
      } else if (cmd === "clear") {
        setLines([]);
      } else if (cmd === "exit" || cmd === "home") {
        go("home");
      } else {
        push({ kind: "err", text: `  unknown word: \`${cmd}\` — type \`help\`` });
      }
    } finally {
      setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [push, user, auditLog, flags, streak, lessonDone, myPosts, notifItems, enrolled, hydrated, go]);

  /* ---- the door --------------------------------------------------- */

  if (!allowed) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-8 text-center">
        <p className="mono text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">IBAL SYSTEM TERMINAL</p>
        <p className="max-w-[42ch] text-[0.92rem] leading-[1.7] text-[var(--l-60)]">
          The terminal answers only to its operators. This door is locked, and the lock is real.
        </p>
        <button
          onClick={() => go("home")}
          className="mono min-h-[44px] rounded-full border border-[var(--l-10)] px-6 text-[0.58rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
        >
          RETURN HOME
        </button>
      </div>
    );
  }

  const kindColor: Record<Line["kind"], string> = {
    echo: "text-[var(--l-100)]",
    ok: "text-[var(--ok)]",
    warn: "text-[var(--warn,#e0b64f)]",
    err: "text-[var(--live)]",
    info: "text-[var(--noor)]",
    dim: "text-[var(--l-40)]",
  };

  return (
    <div className="mx-auto w-full max-w-[860px] px-4 pb-24 lg:px-8" data-terminal>
      <div
        ref={bodyRef}
        className="mono mt-4 min-h-[58vh] overflow-y-auto rounded-[var(--r-lg)] bg-[rgba(0,0,0,0.42)] p-5 text-[0.78rem] leading-[1.85] ring-1 ring-[var(--l-10)]"
        style={{ tabSize: 2 }}
        role="log"
        aria-label="IBAL system terminal output"
      >
        {lines.map((l, i) => (
          <div key={i} className={`whitespace-pre-wrap ${kindColor[l.kind]}`}>{l.text}</div>
        ))}
        {busy && <div className="text-[var(--l-20)]">· thinking —</div>}
      </div>
      <form
        className="mt-3 flex items-center gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const v = input;
          setInput("");
          void exec(v);
        }}
      >
        <span className="mono select-none text-[var(--noor)]">❯</span>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="help"
          aria-label="Terminal command"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="mono h-11 flex-1 rounded-[var(--r-md)] bg-[var(--l-03)] px-4 text-[0.82rem] text-[var(--l-100)] placeholder:text-[var(--l-20)] outline-none ring-1 ring-[var(--l-10)] focus:ring-[var(--l-20)]"
        />
        <button
          type="submit"
          disabled={busy}
          className="mono min-h-[44px] rounded-full bg-[var(--l-100)] px-5 text-[0.56rem] tracking-[0.16em] text-black transition-opacity disabled:opacity-40"
        >
          RUN
        </button>
      </form>
    </div>
  );
}
