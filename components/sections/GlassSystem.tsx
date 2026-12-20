"use client";

import { Reveal, Section, Plinth } from "@/lib/motion";

const TIERS = [
  {
    name: "Veil",
    cls: "glass glass--veil",
    fill: "2–3% white fill",
    blur: "14 px blur",
    edge: "softest rim",
    use: "Trays, secondary overlays, toolbars resting above content.",
  },
  {
    name: "Panel",
    cls: "glass",
    fill: "4% white fill",
    blur: "22 px blur",
    edge: "standard rim",
    use: "Cards, sheets, sidebars, players — the everyday surface.",
  },
  {
    name: "Prism",
    cls: "glass glass--prism",
    fill: "7% white fill",
    blur: "34 px blur",
    edge: "brightest rim",
    use: "Command surfaces, active modals, Noor's panel. Used rarely.",
  },
];

const LAWS = [
  "Glass exists only where something moves beneath it.",
  "Glass never stacks on glass more than twice.",
  "A glass surface must always hint at the world passing behind it.",
  "Blur is depth of field, not fog — content behind glass stays legible as shape and light.",
];

export default function GlassSystem() {
  return (
    <Section
      id="glass"
      index="04"
      kicker="Glass System"
      title={
        <>
          Veil. Panel. <span className="italic text-[var(--noor)]">Prism.</span>
        </>
      }
      lede="IBAL's glass is its own interpretation: surfaces defined by the light that passes through them. Each tier holds a measured amount of blur, fill and edge light — a hierarchy of attention, not a decorative effect."
    >
      {/* live environment */}
      <Plinth label="The three tiers, live over a moving field" note="HOVER TO RAISE">
        <div className="relative overflow-hidden rounded-[var(--r-md)] bg-[var(--s-void)] p-8 md:p-14">
          {/* the world beneath the glass */}
          <div aria-hidden className="absolute inset-0">
            <div
              className="anim-drift absolute h-72 w-72 rounded-full"
              style={{
                left: "8%", top: "-30%",
                background: "radial-gradient(circle, rgba(239,230,209,0.30), transparent 70%)",
                filter: "blur(30px)",
              }}
            />
            <div
              className="anim-drift absolute h-80 w-80 rounded-full"
              style={{
                right: "4%", top: "-10%",
                background: "radial-gradient(circle, rgba(170,195,216,0.26), transparent 70%)",
                filter: "blur(34px)",
                animationDuration: "9s", animationDelay: "1.6s",
              }}
            />
            <div
              className="anim-drift absolute h-64 w-64 rounded-full"
              style={{
                left: "42%", bottom: "-42%",
                background: "radial-gradient(circle, rgba(183,169,216,0.26), transparent 70%)",
                filter: "blur(30px)",
                animationDuration: "8s", animationDelay: "3.2s",
              }}
            />
            <div className="absolute inset-x-10 top-1/2 h-px bg-[rgba(255,255,255,0.10)]" />
          </div>

          <div className="relative grid grid-cols-1 gap-6 sm:grid-cols-3">
            {TIERS.map((t, i) => (
              <Reveal key={t.name} delay={i * 0.1} y={18}>
                <div className={`${t.cls} grain group flex min-h-[190px] cursor-default flex-col justify-between p-6 transition-transform duration-500 hover:-translate-y-1.5`}>
                  <div>
                    <span className="serif text-[1.5rem] italic text-[var(--l-100)]">{t.name}</span>
                    <p className="mt-2 text-[0.8rem] leading-[1.6] text-[var(--l-40)]">{t.use}</p>
                  </div>
                  <div className="mono mt-6 flex flex-wrap gap-x-4 gap-y-1 text-[0.6rem] uppercase tracking-[0.16em] text-[var(--l-40)]">
                    <span>{t.fill}</span>
                    <span>{t.blur}</span>
                    <span>{t.edge}</span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Plinth>

      <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-[1.2fr_1fr]">
        {/* spec table */}
        <Plinth label="Glass specification" pad="p-8 md:p-10">
          <div className="flex flex-col">
            <div className="mono grid grid-cols-[88px_1fr_1fr_1fr] gap-4 border-b border-[var(--l-06)] pb-3 text-[0.62rem] uppercase tracking-[0.18em] text-[var(--l-20)]">
              <span>Level</span><span>Fill</span><span>Blur</span><span>Edge light</span>
            </div>
            {TIERS.map((t) => (
              <div key={t.name} className="group grid grid-cols-[88px_1fr_1fr_1fr] gap-4 border-b border-[var(--l-06)] py-4 last:border-b-0">
                <span className="serif text-[1.1rem] italic text-[var(--noor-deep)]">{t.name}</span>
                <span className="mono text-[0.72rem] text-[var(--l-40)] transition-colors group-hover:text-[var(--l-60)]">{t.fill}</span>
                <span className="mono text-[0.72rem] text-[var(--l-40)] transition-colors group-hover:text-[var(--l-60)]">{t.blur}</span>
                <span className="mono text-[0.72rem] text-[var(--l-40)] transition-colors group-hover:text-[var(--l-60)]">{t.edge}</span>
              </div>
            ))}
          </div>
        </Plinth>

        {/* laws */}
        <Plinth label="Laws of glass" pad="p-8">
          <ul className="flex flex-col gap-4">
            {LAWS.map((l, i) => (
              <li key={l} className="flex gap-4 text-[0.88rem] leading-[1.7] text-[var(--l-60)]">
                <span className="serif shrink-0 italic text-[var(--noor-deep)]">{`0${i + 1}`}</span>
                {l}
              </li>
            ))}
          </ul>
          <div className="hairline my-7" />
          <p className="text-[0.84rem] leading-[1.7] text-[var(--l-40)]">
            Panels appear to float: shadow is drawn in true black beneath them,
            light is drawn along their rim. Nothing between.
          </p>
        </Plinth>
      </div>
    </Section>
  );
}
