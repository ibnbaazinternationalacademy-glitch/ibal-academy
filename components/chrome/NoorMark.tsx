/* ============================================================
   THE NOOR MARK — the glyph of IBAL.

   "Light upon light" (نُورٌ عَلَىٰ نُورٍ) rendered as geometry:
   a core of light, held inside a thin ring of light, with a
   second, smaller light resting upon that ring. One idea,
   drawn with three circles — recognizable at 16px, timeless
   at 512px. The living, animated presence remains NoorOrb;
   the mark is its still twin, for wordmarks, icons and tiles.
   ============================================================ */

export default function NoorMark({
  size = 24,
  className = "",
  title,
}: {
  size?: number;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      className={className}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <radialGradient id="noor-mark-core" cx="38%" cy="32%" r="80%">
          <stop offset="0%" stopColor="#fffdf4" />
          <stop offset="55%" stopColor="#efe6d1" />
          <stop offset="100%" stopColor="#d9c69b" />
        </radialGradient>
      </defs>
      {/* the ring of light — the lamp's orbit */}
      <circle
        cx="24" cy="24" r="15.5"
        stroke="var(--noor, #efe6d1)"
        strokeOpacity="0.55"
        strokeWidth="2.4"
      />
      {/* the core of light */}
      <circle cx="24" cy="24" r="7.2" fill="url(#noor-mark-core)" />
      {/* the second light, resting upon the ring — light upon light */}
      <circle cx="35" cy="13" r="3.1" fill="var(--noor, #efe6d1)" />
    </svg>
  );
}
