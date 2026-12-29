/* ============================================================
   IBAL DESIGN LANGUAGE — "LUMEN" · v2.0 · THE TOKEN SOURCE
   One typed module every screen, component and lab may read;
   the CSS variables remain the runtime truth (globals.css) —
   these constants NAME them, so no component ever hardcodes
   a color, a radius, a duration or a shadow by hand.

   The law of Lumen v2: light is the material, dark is the
   canvas, motion is the breath, and honesty is the tone.
   ============================================================ */

/* ---- STRATA · layered surfaces ------------------------------------
   Surfaces do not "have a color"; they sit at a depth between the
   void and the light. var(--s-*) carries the real value. */
export const STRATA = {
  void: "var(--s-void)",
  abyss: "var(--s-abyss)",
  s1: "var(--s-1)",
  s2: "var(--s-2)",
  s3: "var(--s-3)",
  s4: "var(--s-4)",
  s5: "var(--s-5)",
} as const;

/* ---- LIGHT · the measured white scale ------------------------------
   Text is never gray. White at measured opacity; never below 40%
   for readable text. */
export const LIGHT = {
  100: "var(--l-100)",
  80: "var(--l-80)",
  60: "var(--l-60)",
  40: "var(--l-40)",
  20: "var(--l-20)",
  10: "var(--l-10)",
  6: "var(--l-06)",
  3: "var(--l-03)",
} as const;

/* ---- CHROMA · the restrained accents ------------------------------- */
export const CHROMA = {
  noor: "var(--noor)",           // warm ivory — the primary voice
  noorDeep: "var(--noor-deep)",  // champagne — numerals & rare moments
  noorGlow: "var(--noor-glow)",
  auraIce: "var(--aura-ice)",    // AI spectral — cool end
  auraViolet: "var(--aura-violet)", // AI spectral — deep end
  live: "var(--live)",           // soft ember — live/record, never alarm
  ok: "var(--ok)",               // status micro-dots only
  warn: "var(--warn)",           // the amber of honest simulation
} as const;

/* ---- SEMANTIC ROLES · what each accent MEANS -----------------------
   Components read roles, not raw accents — a "success" or a
   "simulation" is one token everywhere, retunable in one place. */
export const ROLE = {
  brand: CHROMA.noor,
  ai: CHROMA.auraIce,
  aiDeep: CHROMA.auraViolet,
  live: CHROMA.live,
  success: CHROMA.ok,
  warning: CHROMA.warn,
  surfaceRest: STRATA.s3,
  surfaceRaised: STRATA.s4,
  surfaceHover: STRATA.s5,
  textPrimary: LIGHT[100],
  textSecondary: LIGHT[80],
  textTertiary: LIGHT[60],
  textQuiet: LIGHT[40],
  hairline: "var(--hairline)",
  glassFill: "var(--glass-fill-a)",
  prismFill: "var(--prism-fill-a)",
} as const;

/* ---- RADIUS · the soft architecture --------------------------------- */
export const RADII = {
  xs: "var(--r-xs)", // 8  — chips, dots, inline
  sm: "var(--r-sm)", // 12 — inputs, small cards
  md: "var(--r-md)", // 18 — cards, wells
  lg: "var(--r-lg)", // 26 — sheets, panels
  xl: "var(--r-xl)", // 34 — the big canvases
} as const;

/* ---- SPACE · the 4px breath -----------------------------------------
   The scale the whole layout breathes on. Use via the CSS vars in
   style, or the Tailwind equivalents (2/4/6/8…) — never arbitrary
   pixel padding in new code. */
export const SPACE = {
  1: "4px",
  2: "8px",
  3: "12px",
  4: "16px",
  5: "20px",
  6: "24px",
  8: "32px",
  10: "40px",
  12: "48px",
  16: "64px",
  20: "80px",
  24: "96px",
} as const;

/* ---- TYPE · the three families and their scale -----------------------
   Serif carries the voice (display, headings), sans carries the
   interface, mono carries the machine's numbers and kickers, Arabic
   is a first-class citizen beside every Latin string. */
export const TYPE = {
  families: {
    serif: "var(--font-serif)",
    sans: "var(--font-sans)",
    mono: "var(--font-mono)",
    arabic: "var(--font-arabic)",
  },
  sizes: {
    displayXl: "var(--t-display-xl)",
    display: "var(--t-display)",
    h1: "var(--t-h1)",
    h2: "var(--t-h2)",
    h3: "var(--t-h3)",
    bodyLg: "var(--t-body-lg)",
    body: "var(--t-body)",
    sm: "var(--t-sm)",
    micro: "var(--t-micro)",
  },
} as const;

/* ---- ARABIC · the second first-class script --------------------------
   Arabic display gets its own measured sizes — the Qurʾān's script
   is never squeezed into Latin metrics. RTL is a layout law, not a
   text-align hack (dir="rtl" containers only). */
export const ARABIC = {
  families: { arabic: "var(--font-arabic)" },
  sizes: {
    ayah: "clamp(1.5rem, 2.6vw, 2.1rem)",   // the Qurʾān's own voice
    ayahLarge: "clamp(1.9rem, 3.4vw, 2.9rem)", // mushaf reading mode
    display: "var(--t-h2)",
    body: "1.05rem",
  },
  lineHeight: { ayah: 2.05, body: 1.85 },
} as const;

/* ---- MOTION · the breath ---------------------------------------------
   Six durations, four easings, one law: movement explains structure;
   reduced-motion strips travel, never presence. */
export const MOTION = {
  ease: {
    glide: "var(--ease-glide)",
    rise: "var(--ease-rise)",
    breathe: "var(--ease-breathe)",
    swift: "var(--ease-swift)",
  },
  duration: {
    instant: 0.12,
    swift: 0.22,
    glide: 0.34,
    rise: 0.55,
    cinematic: 0.85,
  },
} as const;

/* ---- ELEVATION · shadow as light ------------------------------------- */
export const ELEV = {
  1: "var(--elev-1)", // resting cards
  2: "var(--elev-2)", // raised panels, hover crest
  3: "var(--elev-3)", // sheets, dialogs
  4: "var(--elev-4)", // the immersive overlays
} as const;

/* ---- Z · the standing order of layers --------------------------------- */
export const Z = {
  ambient: 0,   // the light behind everything
  content: 10,  // screens
  rail: 40,     // desktop side rail
  header: 50,   // top bar
  dock: 60,     // mobile bottom dock
  sheet: 70,    // dialogs, drawers, bottom sheets
  toast: 90,    // the words that arrive
  veil: 95,     // connection veil, camera veil
  boot: 100,    // the boot veil
} as const;

/* ---- BREAKPOINTS · four canvases -------------------------------------- */
export const BREAKPOINTS = {
  mobile: 0,
  tablet: 640,
  laptop: 1024,
  desktop: 1280,
} as const;
export type Breakpoint = keyof typeof BREAKPOINTS;

/* ---- TOUCH · the finger's law ------------------------------------------ */
export const TOUCH = {
  minTarget: 44, // px — Apple HIG / WCAG 2.5.8; every hit area obeys
  minSpacing: 8, // px between adjacent targets
} as const;

/* ---- FOCUS · the keyboard's own light ----------------------------------- */
export const FOCUS_RING = "var(--focus-ring)";

/* the numeric values behind the CSS variables — for canvases and
   measurements that truly need raw numbers (charts, gestures) */
export const RAW = {
  radiusPx: { xs: 8, sm: 12, md: 18, lg: 26, xl: 34 },
  spacePx: { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64, 20: 80, 24: 96 },
} as const;
