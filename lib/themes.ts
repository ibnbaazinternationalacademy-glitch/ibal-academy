/* ============================================================
   IBAL THEMES — light temperatures, not reskins.

   A theme re-lights the same material: the strata, the light
   scale, the accent, the glass. Structure, type and motion
   never change — a hand moving between themes still knows
   the building by touch.

   The dark family keeps white light on deep strata and only
   retunes accent + strata tint. The light family inverts the
   light scale (ink on paper) and re-cuts the glass material,
   so the same components stay readable without a single
   component-level change.
   ============================================================ */

export type ThemeId =
  | "oled"     // OLED Black — the default canvas
  | "light"    // Light Mode — soft neutral daylight
  | "pure"     // Pure White — the canvas of print
  | "paper"    // Warm Paper — cream, ink, the manuscript desk
  | "gold"     // Noor Gold — the accent deepened
  | "royal"    // Royal Purple — dusk strata
  | "emerald"  // Emerald — deep garden darks
  | "ocean"    // Ocean Blue — midnight water
  | "sunset"   // Sunset — the hour before maghrib
  | "system";  // follows the device's day and night

export type ThemeDef = {
  id: ThemeId;
  label: string;
  note: string;
  kind: "dark" | "light" | "system";
  /* the picker's swatch — canvas + accent as the hand will see them */
  swatch: { canvas: string; accent: string };
};

export const THEMES: ThemeDef[] = [
  { id: "oled", label: "OLED Black", note: "The default canvas — true black, ivory light", kind: "dark", swatch: { canvas: "#020203", accent: "#efe6d1" } },
  { id: "light", label: "Light Mode", note: "Soft neutral daylight", kind: "light", swatch: { canvas: "#f3f3f5", accent: "#8a6d2f" } },
  { id: "pure", label: "Pure White", note: "The canvas of print", kind: "light", swatch: { canvas: "#ffffff", accent: "#55401c" } },
  { id: "paper", label: "Warm Paper", note: "Cream, ink, the manuscript desk", kind: "light", swatch: { canvas: "#f4efe4", accent: "#7c5f24" } },
  { id: "gold", label: "Noor Gold", note: "The accent deepened; dark stays", kind: "dark", swatch: { canvas: "#060502", accent: "#f5dfae" } },
  { id: "royal", label: "Royal Purple", note: "Dusk strata, amethyst light", kind: "dark", swatch: { canvas: "#050208", accent: "#d8c6ef" } },
  { id: "emerald", label: "Emerald", note: "Deep garden darks, living light", kind: "dark", swatch: { canvas: "#020604", accent: "#cfe8d2" } },
  { id: "ocean", label: "Ocean Blue", note: "Midnight water, moonlight", kind: "dark", swatch: { canvas: "#02050a", accent: "#d3e2f2" } },
  { id: "sunset", label: "Sunset", note: "The hour before maghrib", kind: "dark", swatch: { canvas: "#060302", accent: "#f2ddc9" } },
  { id: "system", label: "System", note: "Day and night, from your device", kind: "system", swatch: { canvas: "#101015", accent: "#efe6d1" } },
];

export const DEFAULT_THEME: ThemeId = "oled";

export function isThemeId(v: unknown): v is ThemeId {
  return typeof v === "string" && THEMES.some((t) => t.id === v);
}

/* what a chosen theme resolves to on this device *right now* —
   "system" watches the OS preference and the hour of day */
export function resolveTheme(id: ThemeId): Exclude<ThemeId, "system"> {
  if (id !== "system") return id;
  try {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: light)").matches) {
      const h = new Date().getHours();
      /* night hours still belong to the dark canvas — a light theme
         at 02:00 is a luminance injury, not a preference */
      if (h >= 6 && h < 20) return "light";
    }
  } catch { /* matchMedia unavailable */ }
  return "oled";
}

/* apply + return the resolver so the caller can react to "system" flips */
export function applyTheme(id: ThemeId): Exclude<ThemeId, "system"> {
  const resolved = resolveTheme(id);
  try {
    if (typeof document !== "undefined") {
      if (resolved === "oled") delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = resolved;
    }
  } catch { /* SSR / private mode */ }
  return resolved;
}

/* live "system" watcher — returns a cleanup */
export function watchSystemTheme(id: ThemeId, onChange: () => void): () => void {
  if (typeof window === "undefined" || id !== "system" || !window.matchMedia) return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: light)");
  const handler = () => onChange();
  mq.addEventListener?.("change", handler);
  return () => mq.removeEventListener?.("change", handler);
}
