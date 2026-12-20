"use client";

import { Reveal, Section, Plinth } from "@/lib/motion";

const FAMILIES = [
  {
    name: "Instrument Sans",
    role: "The interface — navigation, controls, body",
    sample: (
      <div className="flex flex-col gap-1.5">
        <span className="font-normal text-[1.9rem] leading-tight text-[var(--l-100)]">A calm surface for a deep purpose</span>
        <span className="font-medium text-[1.9rem] leading-tight text-[var(--l-80)]">A calm surface for a deep purpose</span>
        <span className="font-semibold text-[1.9rem] leading-tight text-[var(--l-60)]">A calm surface for a deep purpose</span>
      </div>
    ),
    meta: "400 · 500 · 600 · LATIN",
  },
  {
    name: "Instrument Serif",
    role: "The voice — headlines, numerals, reflection",
    sample: (
      <div className="flex flex-col gap-1.5">
        <span className="serif text-[2.2rem] leading-tight text-[var(--l-100)]">Where attention rests, light follows</span>
        <span className="serif italic text-[2.2rem] leading-tight text-[var(--noor-deep)]">Where attention rests, light follows</span>
      </div>
    ),
    meta: "400 · ITALIC · EDITORIAL ONLY",
  },
  {
    name: "IBM Plex Sans Arabic",
    role: "العربية — first-class, never a fallback",
    sample: (
      <div dir="rtl" className="flex flex-col items-start gap-1.5">
        <span className="ar font-light text-[2rem] leading-[1.5] text-[var(--l-100)]">العِلْمُ نُورٌ وَالنُّورُ لا يُسْتَعْجَل</span>
        <span className="ar font-semibold text-[2rem] leading-[1.5] text-[var(--l-60)]">العِلْمُ نُورٌ وَالنُّورُ لا يُسْتَعْجَل</span>
      </div>
    ),
    meta: "300 · 400 · 500 · 600 · RTL NATIVE",
  },
  {
    name: "Geist Mono",
    role: "The data — time, progress, structure",
    sample: (
      <div className="flex flex-col gap-2">
        <span className="mono text-[1.3rem] tracking-[0.06em] text-[var(--l-100)]">SURA:H 067 · 03:41:22 · 98.4%</span>
        <span className="mono text-[0.72rem] uppercase tracking-[0.24em] text-[var(--l-40)]">Labels · Timestamps · Coordinates of the system</span>
      </div>
    ),
    meta: "400 · 500 · TABULAR",
  },
];

const SCALE: [string, string, string, number, string][] = [
  ["Display", "96 / 0.98", "serif", 1, "The one moment per screen allowed to be enormous."],
  ["Headline", "52 / 1.08", "serif", 0.72, "Section openings."],
  ["Title", "28 / 1.15", "sans", 0.5, "Component titles, card headers."],
  ["Body large", "18 / 1.7", "sans", 0.36, "Ledlines, intros."],
  ["Body", "16 / 1.7", "sans", 0.28, "The reading voice. Most of the product."],
  ["Caption", "13 / 1.5", "sans", 0.2, "Meta, assistance."],
  ["Micro", "11 / 0.18em", "mono", 0.14, "Kickers, coordinates — always uppercase, always tracked."],
];

const RULES = [
  "Display breathes at 0.98–1.1 line-height. Body rests at 1.7–1.8. Nothing in between.",
  "Display tracking tightens (−1.5%). Uppercase tracking widens (+18–22%). Body never tracks.",
  "Arabic follows its own metrics — its own family, its own rhythm, RTL always. It is never squeezed into Latin spacing.",
  "Numbers in data contexts are always mono. Numbers in reflection are serif italic.",
  "Serif italic marks meaning: quotes, numerals, moments the learner should feel.",
];

export default function Typography() {
  return (
    <Section
      id="type"
      index="05"
      kicker="Typography"
      title={
        <>
          A voice in <span className="italic text-[var(--noor)]">two scripts.</span>
        </>
      }
      lede="Typography carries the personality of IBAL: elegant, calm, precise. Latin and Arabic are equal citizens — two scripts, one rhythm. Four families, each with one job, never mixed."
    >
      {/* families */}
      <Plinth label="The four families" note="ONE JOB EACH">
        <div className="flex flex-col">
          {FAMILIES.map((f, i) => (
            <Reveal key={f.name} delay={i * 0.05} y={14}>
              <div className="grid grid-cols-1 gap-6 border-b border-[var(--l-06)] py-9 first:pt-2 last:border-b-0 last:pb-2 md:grid-cols-[240px_1fr] md:gap-10">
                <div>
                  <h3 className="text-[1.02rem] font-medium text-[var(--l-100)]">{f.name}</h3>
                  <p className="mt-1.5 text-[0.82rem] text-[var(--l-40)]">{f.role}</p>
                  <span className="mono mt-3 block text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">{f.meta}</span>
                </div>
                <div className="overflow-hidden">{f.sample}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </Plinth>

      {/* scale */}
      <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-[1.3fr_1fr]">
        <Plinth label="Scale — seven steps, no exceptions" pad="p-8 md:p-10">
          <div className="flex flex-col gap-1">
            {SCALE.map(([name, spec, fam, size, note], i) => (
              <Reveal key={name as string} delay={i * 0.04} y={10}>
                <div className="group flex items-baseline gap-6 border-b border-[var(--l-06)] py-4 last:border-b-0">
                  <span className="mono w-[110px] shrink-0 text-[0.64rem] uppercase tracking-[0.18em] text-[var(--l-40)]">{name}</span>
                  <span className="mono w-[86px] shrink-0 text-[0.64rem] text-[var(--l-20)]">{spec}</span>
                  <span
                    className={`${fam === "serif" ? "serif" : fam === "mono" ? "mono" : ""} truncate text-[var(--l-100)] transition-colors duration-500 group-hover:text-[var(--noor)]`}
                    style={{ fontSize: `calc(0.85rem * ${size / 0.14})`, maxHeight: "3.2em" }}
                  >
                    {fam === "mono" ? "IBAL · LUMEN V1.0" : "Learning, illuminated"}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="mt-7 text-[0.82rem] leading-[1.7] text-[var(--l-40)]">{SCALE[0][4] as string}</p>
        </Plinth>

        {/* bilingual pairing + rules */}
        <div className="flex flex-col gap-10">
          <Plinth label="Bilingual pairing — one hierarchy, two scripts">
            <div className="flex flex-col gap-8 py-2">
              <div>
                <span className="kicker">EN — PRIMARY</span>
                <p className="serif mt-4 text-[2.1rem] leading-[1.15] text-[var(--l-100)]">
                  Knowledge is <span className="italic text-[var(--noor)]">light.</span>
                </p>
              </div>
              <div className="hairline" />
              <div>
                <span className="kicker">AR — المساواة التامة</span>
                <p className="ar mt-4 text-[2rem] font-light leading-[1.65] text-[var(--l-100)]">
                  العِلْمُ <span className="text-[var(--noor)]">نُورٌ</span>
                </p>
              </div>
            </div>
          </Plinth>

          <Plinth label="Laws of typography" pad="p-8">
            <ul className="flex flex-col gap-3.5">
              {RULES.map((r, i) => (
                <li key={r} className="flex gap-4 text-[0.86rem] leading-[1.65] text-[var(--l-60)]">
                  <span className="serif shrink-0 italic text-[var(--noor-deep)]">{`0${i + 1}`}</span>
                  {r}
                </li>
              ))}
            </ul>
          </Plinth>
        </div>
      </div>
    </Section>
  );
}
