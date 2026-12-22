"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Download, Link2, Share2 } from "lucide-react";
import { useIBALSafe } from "@/lib/store";
import { Sheet } from "@/components/app/kit";
import { NoorDot } from "@/components/noor/NoorOrb";
import type { ShareSpec } from "@/lib/celebrate";

/* ============================================================
   THE SHARE CARD — an achievement worth keeping becomes an
   artifact worth sending. Identity, the moment, the light of
   the house, and a way back — one face, premium at rest and
   alive on hover. Saved as a true image; shared by the hand
   the platform already has (Web Share) with a link that
   always works.
   ------------------------------------------------------------
   BORN IN THE EXPERIENCE EVOLUTION SPRINT · PROMOTED TO PRODUCTION
   ============================================================ */

export function shareLinkFor(id: string): string {
  return `ibal.app/l/${id}`;
}

export function ShareCardFace({ spec, compact }: { spec: ShareSpec; compact?: boolean }) {
  const { user } = useIBALSafe() ?? { user: null };
  const reduce = useReducedMotion();
  const name = user?.name ?? "A seeker of light";
  const today = useMemo(
    () =>
      new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
    [],
  );

  return (
    <div
      className="glass glass--prism grain group/card relative mx-auto aspect-[4/5] w-full max-w-[400px] overflow-hidden rounded-[var(--r-xl)]"
      style={{ boxShadow: "0 24px 70px -30px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.14)" }}
    >
      {/* the top light */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-2/5" style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(239,230,209,0.13), transparent 78%)" }} />
      <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(90% 40% at 50% 108%, rgba(183,169,216,0.10), transparent 70%)" }} />

      {/* the traveling shine — one slow pass, rest is the default */}
      {!reduce && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 w-1/3"
          style={{ background: "linear-gradient(100deg, transparent, rgba(255,255,255,0.07), transparent)" }}
          initial={{ x: "-160%", skewX: "-12deg" }}
          animate={{ x: ["-160%", "260%"], skewX: "-12deg" }}
          transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut", repeatDelay: 2.4 }}
        />
      )}

      <div className="relative flex h-full flex-col items-center px-7 py-8 text-center">
        <p className="mono text-[0.56rem] tracking-[0.26em] text-[var(--noor-deep)]">{spec.eyebrow}</p>

        {/* the mihrab — the house's window of light */}
        <div className="relative mt-5 flex h-[104px] w-[84px] items-end justify-center overflow-hidden">
          <span aria-hidden className="absolute inset-x-0 bottom-0 top-2 rounded-t-full" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.30)" }} />
          <span aria-hidden className="absolute inset-x-3 bottom-0 top-5 rounded-t-full" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14)" }} />
          {spec.stat ? (
            <span className="serif relative -mb-0.5 text-[2.6rem] italic leading-none text-[var(--noor-deep)] text-glow">{spec.stat}</span>
          ) : (
            <span className="anim-breathe relative mb-3"><NoorDot size={13} /></span>
          )}
        </div>
        {spec.stat && <p className="mono mt-1.5 text-[0.5rem] tracking-[0.2em] text-[var(--l-20)]">{spec.statLabel}</p>}

        <h3 className={`serif mt-5 text-[var(--l-100)] ${compact ? "text-[1.35rem]" : "text-[1.7rem]"} leading-[1.22]`}>{spec.title}</h3>
        {spec.sub && <p className="mt-2.5 max-w-[30ch] text-[0.84rem] leading-[1.65] text-[var(--l-40)]">{spec.sub}</p>}
        {spec.ar && <p className="ar mt-4 text-[1.25rem] leading-[1.6] text-[var(--noor)]">{spec.ar}</p>}

        <div className="mt-auto w-full pt-6">
          <div className="hairline mb-4" />
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <NoorDot size={7} />
              <span className="mono text-[0.56rem] tracking-[0.3em] text-[var(--l-60)]">IBAL</span>
            </span>
            <span className="mono text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{shareLinkFor(spec.id)}</span>
          </div>
          <p className="mono mt-3 text-[0.48rem] tracking-[0.16em] text-[var(--l-20)]">{name.toUpperCase()} · {today.toUpperCase()}</p>
        </div>
      </div>
    </div>
  );
}

/* ---- the sheet — preview, keep, send ---- */
export function ShareCardSheet({
  open, onClose, spec,
}: {
  open: boolean;
  onClose: () => void;
  spec: ShareSpec | null;
}) {
  const { toast, user } = useIBALSafe() ?? { toast: undefined, user: null };
  const userName = user?.name ?? "";
  const [copied, setCopied] = useState(false);
  const say = (t: string, tone: "ok" | "noor" = "ok") => toast?.(t, tone);
  const link = spec ? shareLinkFor(spec.id) : "";

  const save = () => {
    if (!spec) return;
    try {
      const url = drawCard(spec, userName);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ibal-${spec.id}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      say("The card is saved — made for screenshots, kept as a gift", "noor");
    } catch {
      say("The card could not be drawn here — a screenshot keeps it just as well", "ok");
    }
  };

  const send = async () => {
    if (!spec) return;
    const text = `${spec.title} — ${spec.sub ?? "on IBAL"}`;
    try {
      if (typeof navigator !== "undefined" && "share" in navigator) {
        await navigator.share({ title: "IBAL", text, url: `https://${link}` });
        return;
      }
      throw new Error("no-share");
    } catch (err) {
      if (err instanceof Error && err.message === "no-share") {
        try {
          await navigator.clipboard.writeText(`${text} — https://${link}`);
          say("Copied — the card travels as words now", "noor");
        } catch {
          say("Sharing is quiet here — the link is ready to copy", "ok");
        }
      }
    }
  };

  const copy = async () => {
    if (!spec) return;
    try {
      await navigator.clipboard.writeText(`https://${link}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
      say("The link is in your hand", "ok");
    } catch {
      say("The link: " + link, "ok");
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="A card worth keeping">
      {spec && (
        <div className="flex flex-col items-center gap-5 pb-4">
          <ShareCardFace spec={spec} />
          <div className="flex w-full flex-wrap items-center justify-center gap-2.5">
            <button
              onClick={save}
              className="glass glass--veil flex min-h-[48px] items-center gap-2.5 rounded-full px-5 text-[0.82rem] text-[var(--l-100)] transition-all hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.98]"
            >
              <Download size={14} color="var(--noor)" /> Save the card
            </button>
            <button
              onClick={send}
              className="flex min-h-[48px] items-center gap-2.5 rounded-full px-6 text-[0.82rem] font-medium text-black transition-all hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
            >
              <Share2 size={14} /> Send it
            </button>
            <button
              onClick={copy}
              aria-label="Copy the link"
              className="glass glass--veil flex h-12 w-12 items-center justify-center rounded-full text-[var(--l-60)] transition-all hover:bg-[rgba(255,255,255,0.08)] active:scale-95"
            >
              {copied ? <Check size={15} color="var(--ok)" /> : <Link2 size={15} />}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

/* ============================================================
   THE DRAWING — the same card, rendered to a true image.
   No screenshot hacks: the canvas paints the house's light
   itself, so what is saved matches what is loved.
   ============================================================ */

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawCard(spec: ShareSpec, userName: string): string {
  const W = 880;
  const H = 1100;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("no-canvas");

  const SERIF = "Georgia, 'Times New Roman', serif";
  const MONO = "'SF Mono', Menlo, Consolas, monospace";

  /* the canvas of night */
  ctx.fillStyle = "#050506";
  ctx.fillRect(0, 0, W, H);
  let g = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, H * 0.62);
  g.addColorStop(0, "rgba(239,230,209,0.13)");
  g.addColorStop(1, "rgba(239,230,209,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  g = ctx.createRadialGradient(W / 2, H, 0, W / 2, H, H * 0.5);
  g.addColorStop(0, "rgba(183,169,216,0.10)");
  g.addColorStop(1, "rgba(183,169,216,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  /* the mihrab */
  const archW = 190;
  const archH = 250;
  const archX = W / 2 - archW / 2;
  const archY = 300;
  ctx.strokeStyle = "rgba(239,230,209,0.32)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(archX, archY + archH);
  ctx.lineTo(archX, archY + archW / 2);
  ctx.arc(W / 2, archY + archW / 2, archW / 2, Math.PI, 0);
  ctx.lineTo(archX + archW, archY + archH);
  ctx.stroke();
  ctx.strokeStyle = "rgba(239,230,209,0.14)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(archX + 26, archY + archH);
  ctx.lineTo(archX + 26, archY + archW / 2);
  ctx.arc(W / 2, archY + archW / 2, archW / 2 - 26, Math.PI, 0);
  ctx.lineTo(archX + archW - 26, archY + archH);
  ctx.stroke();

  /* eyebrow */
  ctx.fillStyle = "rgba(217,198,155,0.85)";
  ctx.font = `500 21px ${MONO}`;
  ctx.textAlign = "center";
  try { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "9px"; } catch { /* older engines */ }
  ctx.fillText(spec.eyebrow.toUpperCase(), W / 2, 196);
  try { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px"; } catch { /* — */ }

  /* the stat, inside the arch */
  if (spec.stat) {
    ctx.fillStyle = "#efe6d1";
    ctx.font = `italic 500 104px ${SERIF}`;
    ctx.fillText(spec.stat, W / 2, archY + archH + 6);
    ctx.fillStyle = "rgba(255,255,255,0.34)";
    ctx.font = `500 18px ${MONO}`;
    ctx.fillText(spec.statLabel?.toUpperCase() ?? "", W / 2, archY + archH + 44);
  } else {
    const dot = ctx.createRadialGradient(W / 2, archY + archH - 90, 0, W / 2, archY + archH - 90, 34);
    dot.addColorStop(0, "rgba(255,255,255,0.95)");
    dot.addColorStop(0.55, "rgba(239,230,209,0.85)");
    dot.addColorStop(1, "rgba(217,198,155,0)");
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(W / 2, archY + archH - 90, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  /* the words */
  let y = spec.stat ? 660 : 640;
  ctx.fillStyle = "#f4f0e6";
  ctx.font = `500 46px ${SERIF}`;
  const titleLines = wrap(ctx, spec.title, W - 200);
  for (const line of titleLines) {
    ctx.fillText(line, W / 2, y);
    y += 58;
  }

  if (spec.sub) {
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = `400 24px ${SERIF}`;
    for (const line of wrap(ctx, spec.sub, W - 260).slice(0, 3)) {
      ctx.fillText(line, W / 2, y + 12);
      y += 36;
    }
  }

  if (spec.ar) {
    ctx.fillStyle = "rgba(239,230,209,0.9)";
    ctx.font = `500 36px ${SERIF}`;
    ctx.fillText(spec.ar, W / 2, y + 52);
    y += 52;
  }

  /* the footer */
  const fy = H - 130;
  ctx.strokeStyle = "rgba(255,255,255,0.09)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(120, fy);
  ctx.lineTo(W - 120, fy);
  ctx.stroke();

  const dot = ctx.createRadialGradient(150, fy + 44, 0, 150, fy + 44, 9);
  dot.addColorStop(0, "#ffffff");
  dot.addColorStop(0.6, "rgba(239,230,209,0.9)");
  dot.addColorStop(1, "rgba(217,198,155,0)");
  ctx.fillStyle = dot;
  ctx.beginPath();
  ctx.arc(150, fy + 44, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.62)";
  ctx.font = `500 22px ${MONO}`;
  try { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "10px"; } catch { /* — */ }
  ctx.fillText("IBAL", 170, fy + 51);
  try { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px"; } catch { /* — */ }

  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(255,255,255,0.36)";
  ctx.font = `500 19px ${MONO}`;
  ctx.fillText(`ibal.app/l/${spec.id}`, W - 120, fy + 51);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.30)";
  ctx.font = `500 17px ${MONO}`;
  try { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "5px"; } catch { /* — */ }
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }).toUpperCase();
  ctx.fillText(`${(userName || "A SEEKER OF LIGHT").toUpperCase()} · ${today}`, W / 2, H - 56);
  try { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px"; } catch { /* — */ }

  return c.toDataURL("image/png");
}
