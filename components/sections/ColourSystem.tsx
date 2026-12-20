"use client";

import { Reveal, Section, Plinth } from "@/lib/motion";

const STRATA = [
  ["Void", "#000000", "The canvas. True OLED black. Only light may rest on the void."],
  ["Abyss", "#020203", "The page — the room the product lives in."],
  ["Stratum 1", "#060608", "Resting backdrops beneath content."],
  ["Stratum 2", "#0a0a0e", "Recessed wells — inputs, trays, the shadow side of fields."],
  ["Stratum 3", "#101015", "Resting surfaces. The default body of a panel."],
  ["Stratum 4", "#16161d", "Raised surfaces, hover crests, elevated cards."],
  ["Stratum 5", "#1e1e27", "The highest elevation — where light gathers."],
];

const LUMEN = [
  ["96%", "Headlines and primary statements"],
  ["80%", "Body text — the reading voice"],
  ["58%", "Secondary text, ledes, quiet guidance"],
  ["40%", "Labels, captions, tertiary detail"],
  ["20%", "Structural light — resting icons, disabled states"],
  ["10%", "Hairlines and dividers"],
  ["6%", "Glass fill and rims"],
  ["3%", "Atmosphere"],
];

const CHROMA = [
  {
    name: "Noor",
    swatch: "#efe6d1",
    hex: "#EFE6D1",
    role: "The primary accent. Used like candlelight — small, warm, precious. Focus, selection, the speaking AI.",
  },
  {
    name: "Noor Deep",
    swatch: "#d9c69b",
    hex: "#D9C69B",
    role: "Champagne. Reserved for serif numerals and rare editorial moments.",
  },
  {
    name: "Aura",
    swatch: "linear-gradient(115deg, #aac3d8, #b7a9d8)",
    hex: "#AAC3D8 → #B7A9D8",
    role: "The spectral range. Reserved exclusively for Noor's presence. Never used elsewhere.",
  },
  {
    name: "Embers",
    swatch: "#e28a76",
    hex: "#E28A76 · #9DB8A2 · #D8B878",
    role: "Live, status, warning. Micro-signals only — dots and strokes, never surfaces.",
  },
];

const LAWS = [
  "Black is never flat. Every surface sits on a stratum and catches its own light.",
  "Colour never fills a surface. Light does.",
  "The warm accent covers less than five percent of any composition.",
  "No hue that could belong to another product may enter IBAL.",
];

export default function ColourSystem() {
  return (
    <Section
      id="colour"
      index="02"
      kicker="Colour System"
      title={
        <>
          The colour of <span className="italic text-[var(--noor)]">depth.</span>
        </>
      }
      lede="IBAL does not decorate with colour. It composes with depth: layered OLED blacks that feel near-infinite, measured doses of white light, and one warm accent. Everything else is restraint."
    >
      {/* strata */}
      <Plinth label="Strata — surfaces ascend toward light" note="7 STEPS · OLED TRUE BLACK">
        <div className="flex flex-col gap-2.5">
          {STRATA.map(([name, hex, role], i) => (
            <Reveal key={hex} delay={i * 0.05} y={12}>
              <div className="group flex items-center gap-5 md:gap-8">
                <div
                  className="relative h-[52px] flex-1 overflow-hidden rounded-[10px] border border-[var(--l-06)] transition-all duration-500 group-hover:border-[var(--l-10)]"
                  style={{
                    background: hex,
                    boxShadow:
                      i === 0
                        ? "inset 0 1px 0 rgba(255,255,255,0.10)"
                        : "inset 0 1px 0 rgba(255,255,255,0.06)",
                  }}
                >
                  <span
                    className="mono absolute left-4 top-1/2 -translate-y-1/2 text-[0.66rem] uppercase tracking-[0.2em]"
                    style={{ color: i < 3 ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.55)" }}
                  >
                    {name}
                  </span>
                </div>
                <div className="w-[190px] shrink-0 md:w-[300px]">
                  <div className="mono text-[0.7rem] tracking-[0.14em] text-[var(--l-40)]">{hex}</div>
                  <div className="mt-1 text-[0.78rem] leading-[1.5] text-[var(--l-20)] transition-colors duration-500 group-hover:text-[var(--l-40)]">
                    {role}
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Plinth>

      {/* lumen scale + chroma side by side */}
      <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-[1.15fr_1fr]">
        <Plinth label="Lumen — one white, measured" note="OPACITY SCALE">
          <div className="flex flex-col">
            {LUMEN.map(([op, role], i) => (
              <Reveal key={op} delay={i * 0.04} y={10}>
                <div className="group flex items-center gap-6 border-b border-[var(--l-06)] py-4 last:border-b-0">
                  <span className="w-[64px] shrink-0 text-[1.35rem] leading-none" style={{ color: `rgba(255,255,255,${parseInt(op) / 100})` }}>
                    Aa
                  </span>
                  <span className="mono w-[44px] shrink-0 text-[0.72rem] text-[var(--l-40)]">{op}</span>
                  <span className="text-[0.82rem] text-[var(--l-20)] transition-colors duration-500 group-hover:text-[var(--l-60)]">
                    {role}
                  </span>
                </div>
              </Reveal>
            ))}
            <p className="mt-6 text-[0.82rem] leading-[1.7] text-[var(--l-40)]">
              Text is never gray. It is white, at a measured opacity — readable
              text never falls below 40%. Below that, light becomes structure.
            </p>
          </div>
        </Plinth>

        <div className="flex flex-col gap-10">
          <Plinth label="Chroma — the only hues permitted" note="4 ENTRIES">
            <div className="flex flex-col gap-4">
              {CHROMA.map((c, i) => (
                <Reveal key={c.name} delay={i * 0.06} y={12}>
                  <div className="group flex items-center gap-5">
                    <div
                      className="relative h-12 w-12 shrink-0 rounded-full border border-[var(--l-10)] transition-transform duration-500 group-hover:scale-105"
                      style={{ background: c.swatch, boxShadow: "0 0 22px -6px rgba(239,230,209,0.4)" }}
                    />
                    <div>
                      <div className="flex items-baseline gap-3">
                        <span className="text-[0.92rem] font-medium text-[var(--l-100)]">{c.name}</span>
                        <span className="mono text-[0.64rem] tracking-[0.08em] text-[var(--l-20)]">{c.hex}</span>
                      </div>
                      <p className="mt-1 max-w-[42ch] text-[0.78rem] leading-[1.55] text-[var(--l-40)]">
                        {c.role}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </Plinth>

          <Plinth label="Laws of colour" pad="p-8">
            <ul className="flex flex-col gap-3.5">
              {LAWS.map((l, i) => (
                <li key={l} className="flex gap-4 text-[0.86rem] leading-[1.65] text-[var(--l-60)]">
                  <span className="serif shrink-0 italic text-[var(--noor-deep)]">{`0${i + 1}`}</span>
                  {l}
                </li>
              ))}
            </ul>
          </Plinth>
        </div>
      </div>
    </Section>
  );
}
