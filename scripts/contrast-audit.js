(() => {
  const cs = getComputedStyle(document.documentElement);
  const pick = (n) => cs.getPropertyValue(n).trim();
  const parse = (c) => {
    if (typeof c !== "string") return null;
    if (c.startsWith("#")) {
      let h = c.slice(1);
      if (h.length === 8) { return { r: parseInt(h.slice(0,2),16), g: parseInt(h.slice(2,4),16), b: parseInt(h.slice(4,6),16), a: parseInt(h.slice(6,8),16)/255 }; }
      if (h.length === 6) { return { r: parseInt(h.slice(0,2),16), g: parseInt(h.slice(2,4),16), b: parseInt(h.slice(4,6),16), a: 1 }; }
    }
    const m = c.match(/rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, ]+([\d.]+))?/);
    if (m) { return { r: +m[1], g: +m[2], b: +m[3], a: m[4] !== undefined ? +m[4] : 1 }; }
    return null;
  };
  const comp = (fg, bg) => {
    const f = parse(fg), b = parse(bg);
    if (!f || !b) return null;
    const r = Math.round(f.r*f.a + b.r*(1-f.a)), g = Math.round(f.g*f.a + b.g*(1-f.a)), bl = Math.round(f.b*f.a + b.b*(1-f.a));
    return "rgb(" + r + "," + g + "," + bl + ")";
  };
  const lum = (c) => {
    const p = parse(c);
    if (!p) return null;
    const f = (v) => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
    return 0.2126*f(p.r) + 0.7152*f(p.g) + 0.0722*f(p.b);
  };
  const ratio = (a, b) => {
    const L1 = lum(a), L2 = lum(b);
    if (L1 == null || L2 == null) return null;
    const hi = Math.max(L1, L2), lo = Math.min(L1, L2);
    return Math.round(((hi+0.05)/(lo+0.05))*100)/100;
  };
  const theme = document.documentElement.getAttribute("data-theme") || document.documentElement.className.slice(0, 20);
  const vals = { l100: pick("--l-100"), l60: pick("--l-60"), l40: pick("--l-40"), l20: pick("--l-20"), s1: pick("--s-1"), s2: pick("--s-2"), abyss: pick("--s-abyss") };
  const bg = vals.abyss || vals.s1;
  return JSON.stringify({ theme, vals, ratios: {
    placeholder_vs_field: ratio(comp(vals.l20, vals.s2), vals.s2),
    body_vs_bg: ratio(comp(vals.l100, bg), bg),
    secondary_vs_bg: ratio(comp(vals.l60, bg), bg),
    tertiary_vs_bg: ratio(comp(vals.l40, bg), bg),
  }});
})();
