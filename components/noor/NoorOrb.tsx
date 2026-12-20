"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";

export type NoorState = "idle" | "thinking" | "responding";

/* ============================================================
   NOOR — the AI presence of IBAL.
   Not an icon. Not a mascot. A quiet luminous companion.
   It breathes when idle, gathers light when thinking,
   and releases it in waves when speaking.
   ============================================================ */

type Particle = {
  a: number;      // angle
  r: number;      // radius (fraction of half-size)
  va: number;     // angular velocity
  vr: number;     // radial velocity
  s: number;      // size
  mix: number;    // 0 = warm light, 1 = spectral
  tw: number;     // twinkle phase
};

export default function NoorOrb({
  size = 200,
  state = "idle",
  className = "",
}: {
  size?: number;
  state?: NoorState;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<NoorState>(state);
  stateRef.current = state;

  useEffect(() => {
    if (size < 56) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const count = 42;
    const rand = (min: number, max: number) => min + Math.random() * (max - min);
    const particles: Particle[] = Array.from({ length: count }, () => ({
      a: rand(0, Math.PI * 2),
      r: rand(0.35, 1.0),
      va: rand(0.15, 0.5) * (Math.random() > 0.5 ? 1 : -1) * 0.6,
      vr: rand(-0.02, 0.06),
      s: rand(0.6, 1.9),
      mix: Math.random(),
      tw: rand(0, Math.PI * 2),
    }));

    let raf = 0;
    let last = performance.now();

    const warm = [239, 230, 209];
    const ice = [170, 195, 216];
    const violet = [183, 169, 216];

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const st = stateRef.current;
      const cx = size / 2;
      const cy = size / 2;
      const R = size / 2;

      ctx.clearRect(0, 0, size, size);

      // particle energy scales with state
      const energy = st === "thinking" ? 1 : st === "responding" ? 0.7 : 0.16;

      for (const p of particles) {
        p.a += p.va * dt * (st === "thinking" ? 1.6 : 0.5);
        p.r += (p.vr + (st === "responding" ? 0.16 : 0)) * dt;
        if (p.r > 1.08) {
          p.r = rand(0.3, 0.5);
          p.vr = rand(0.0, 0.06);
        }
        if (p.r < 0.22) {
          p.r = rand(0.3, 0.5);
        }
        p.tw += dt * 2.2;

        const x = cx + Math.cos(p.a) * p.r * R;
        const y = cy + Math.sin(p.a) * p.r * R;
        const twinkle = 0.5 + 0.5 * Math.sin(p.tw);
        const alpha = (st === "idle" ? 0.22 : 0.62) * twinkle * (0.35 + 0.65 * energy);
        const c =
          p.mix < 0.45
            ? warm
            : p.mix < 0.75
              ? ice
              : violet;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${alpha.toFixed(3)})`;
        ctx.arc(x, y, p.s * (st === "thinking" ? 1.15 : 1), 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  const breatheDur = state === "thinking" ? 3.2 : 5.6;

  return (
    <div
      className={`relative ${className}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {/* aura — the space around the presence */}
      <motion.div
        className="absolute rounded-full"
        style={{
          inset: "-38%",
          background:
            "radial-gradient(circle, rgba(239,230,209,0.20) 0%, rgba(183,169,216,0.10) 34%, rgba(170,195,216,0.06) 52%, transparent 72%)",
          filter: "blur(28px)",
        }}
        animate={{ opacity: state === "idle" ? 0.55 : state === "thinking" ? 0.95 : 1, scale: state === "responding" ? 1.08 : 1 }}
        transition={{ duration: 1.4, ease: "easeInOut" }}
      />

      {/* response rings — light leaving the presence */}
      {state === "responding" &&
        [0, 0.7, 1.4].map((d) => (
          <motion.div
            key={d}
            className="absolute rounded-full border border-[rgba(239,230,209,0.5)]"
            style={{ inset: "6%" }}
            initial={{ scale: 0.75, opacity: 0.65 }}
            animate={{ scale: 2.05, opacity: 0 }}
            transition={{ duration: 2.1, delay: d, repeat: Infinity, ease: "easeOut" }}
          />
        ))}

      {/* breathing body */}
      <motion.div
        className="absolute inset-0"
        animate={{ scale: [1, 1.04, 1] }}
        transition={{ duration: breatheDur, repeat: Infinity, ease: "easeInOut" }}
      >
        {/* spectral field — slowly turning inside the body */}
        <div
          className="anim-spin-slow absolute inset-[7%] rounded-full"
          style={{
            background:
              "conic-gradient(from 0deg, rgba(170,195,216,0.55), rgba(239,230,209,0.55), rgba(183,169,216,0.55), rgba(170,195,216,0.55))",
            filter: "blur(16px)",
            opacity: state === "idle" ? 0.4 : 0.65,
            transition: "opacity 1.2s ease",
          }}
        />

        {/* core — warm light gathered toward the upper left, like a held flame */}
        <div
          className="absolute inset-[10%] rounded-full"
          style={{
            background:
              "radial-gradient(circle at 33% 27%, rgba(255,255,255,0.98) 0%, rgba(246,240,226,0.92) 16%, rgba(239,230,209,0.55) 38%, rgba(214,200,170,0.20) 58%, transparent 74%)",
          }}
        />

        {/* specular point */}
        <div
          className="absolute rounded-full"
          style={{
            left: "27%",
            top: "20%",
            width: "9%",
            height: "9%",
            background: "rgba(255,255,255,0.95)",
            filter: "blur(2px)",
          }}
        />

        {/* rim — the edge that holds the light */}
        <div
          className="absolute inset-[10%] rounded-full"
          style={{
            boxShadow:
              "inset 0 0 18px rgba(255,255,255,0.28), inset -6px -10px 30px rgba(0,0,0,0.5), 0 0 30px -4px rgba(239,230,209,0.35)",
          }}
        />

        {/* particle field */}
        {size >= 56 && (
          <canvas
            ref={canvasRef}
            className="absolute inset-0"
            style={{ width: size, height: size }}
          />
        )}
      </motion.div>
    </div>
  );
}

/* NoorDot — the presence in miniature, used inside chrome, lists and chat */
export function NoorDot({ size = 10, active = true }: { size?: number; active?: boolean }) {
  return (
    <span
      className={active ? "anim-breathe" : ""}
      style={{
        display: "inline-block",
        width: size,
        height: size,
        borderRadius: 9999,
        background:
          "radial-gradient(circle at 35% 30%, #ffffff, #efe6d1 55%, rgba(217,198,155,0.6) 100%)",
        boxShadow: "0 0 10px 1px rgba(239,230,209,0.55)",
        opacity: active ? 1 : 0.4,
      }}
    />
  );
}
