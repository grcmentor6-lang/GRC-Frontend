// Writes src/app/dark.css: every colour rule the utilities compile to, recoloured for html[data-theme="dark"].
// Run with the dev server up:  node scripts/gen-dark.mjs   (again after adding a new colour class under /app)
import fs from "node:fs";
import postcss from "postcss";

const BASE = process.env.BASE ?? "http://localhost:3000";
const html = await (await fetch(BASE + "/app")).text();
const hrefs = [...new Set(html.match(/\/_next\/static\/[^"\\]*\.css/g))];
let css = "";
for (const h of hrefs) css += await (await fetch(BASE + h)).text();
const root = postcss.parse(css);

// ---- colour variables as compiled (hex), the lab() duplicates left out
const vars = {};
root.walkDecls(/^--color-/, (d) => { for (let p = d.parent; p; p = p.parent) if (p.type === "atrule" && (p.name === "supports" || (p.name === "layer" && p.params !== "theme"))) return; if (/^#/.test(d.value)) vars[d.prop] = d.value; });

const hex = (s) => { let h = s.slice(1); if (h.length < 6) h = [...h].map((c) => c + c).join(""); const n = (i) => parseInt(h.slice(i, i + 2), 16); return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 }; };
function parse(s) {
  if (s[0] === "#") return hex(s);
  if (s.startsWith("var(")) { const v = vars[s.slice(4, -1)]; return v ? hex(v) : null; }
  const n = s.match(/[\d.]+%?/g).map((x) => (x.endsWith("%") ? parseFloat(x) / 100 : +x));
  return { r: n[0], g: n[1], b: n[2], a: n[3] ?? 1 };
}
// a hex class with an opacity (bg-[#EEF0FF]/70) compiles to a literal lab(): back to sRGB (CSS Color 4, D50 to D65)
function fromLab(s) {
  const [L, A, B, a = 1] = s.match(/-?[\d.]+%?/g).map((x) => parseFloat(x));
  const fy = (L + 16) / 116, f = (t) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));
  const X = f(fy + A / 500) * 0.96429568, Y = f(fy), Z = f(fy - B / 200) * 0.8251046;
  const enc = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
  return { r: enc(3.1338561 * X - 1.6168667 * Y - 0.4906146 * Z), g: enc(-0.9787684 * X + 1.9161415 * Y + 0.033454 * Z), b: enc(0.0719453 * X - 0.2289914 * Y + 1.4052427 * Z), a };
}
function lch({ r, g, b }) {
  const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const [R, G, B] = [f(r), f(g), f(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, Bb), H: ((Math.atan2(Bb, A) * 180) / Math.PI + 360) % 360 };
}

// ---- the dark palette: navy ground, lavender accent
//          text      pale bg    tint       line       strong
const HUE = {
  indigo: ["#c9c1ff", "#1d1746", "#2a2270", "#4a3ea0", "#a79bff"], // the accent's own family
  blue: ["#9fc2ff", "#10285a", "#173573", "#3a5aa8", "#6f9dff"],
  sky: ["#7dd3fc", "#0a2c4c", "#0e3c66", "#256a96", "#38bdf8"],
  violet: ["#e3b8ff", "#2a1650", "#3a1f6a", "#8a52b8", "#c77dff"], // machine output: pushed towards purple, clear of the accent
  fuchsia: ["#f0abfc", "#361249", "#4a1a60", "#83409f", "#d946ef"],
  rose: ["#fda4af", "#36142f", "#4c1a3a", "#8f3f5f", "#fb7185"],
  orange: ["#fdba74", "#37221f", "#4e2f22", "#9a5f36", "#fb923c"],
  amber: ["#fcd34d", "#322a1c", "#473a1e", "#8a6a35", "#fbbf24"],
  green: ["#6ee7b7", "#0b2e33", "#0f3f3c", "#2a7a60", "#34d399"],
  teal: ["#5eead4", "#0a2d3f", "#0d3c50", "#2a7a80", "#2dd4bf"],
};
function hue(c) {
  const { L, C, H } = c;
  if (C < 0.008) return null;
  if (H >= 200 && H < 272 && C < (L > 0.8 ? 0.022 : 0.052)) return null; // the slates
  if (H >= 270 && H < 292 && C < 0.012) return null;
  if (L < 0.4 && C < 0.05) return null;
  if (H >= 345 || H < 33) return "rose";
  if (H < 45) return "orange";
  if (H < 108) return "amber";
  if (H < 172) return "green";
  if (H < 205) return "teal";
  if (H < 248) return "sky";
  if (H < 270) return "blue";
  if (H < 292) return "indigo";
  if (H < 315) return "violet";
  return "fuchsia";
}
const rgba = (s, a) => { const c = hex(s); return a >= 0.999 ? s : `rgba(${c.r}, ${c.g}, ${c.b}, ${+a.toFixed(3)})`; };
const veil = (a) => rgba("#c2cdee", a);

// The form language's own hues (docs/FORM_LANGUAGE.md), kept apart by hand: by lightness alone the navy and steel
// tints read as greys and would turn into the same indigo.
const FORMS = {
  text: { "#1f3564": "#a5c4ff", "#0b6e99": "#67c8ee", "#9a5216": "#f2b472", "#7c8399": "#6f7baa" }, // the last: a locked tool on the dock, dimmer than an open one
  bg: { "#e8ecf7": "#14275a", "#e2eff6": "#0c3050", "#fbf0e1": "#37261f", "#1f3564": "#7ea6ff", // #1f3564 as a fill is the plaque's rail
    "#eceefb": "#101839", // the AI mentor's panel: a ground, under its cards
    "#12141c": "#050815", "#1f2330": "#1b2657" }, // the desk's dock and the lab consoles stay the darkest thing on screen
  line: { "#b9c4e0": "#5872b8", "#a8cede": "#2f7394", "#e2c49a": "#8a6a45", "#1f3564": "#7ea6ff", "#12141c": "#44528f" },
};
// Light keeps these as drawn: they are the form language's own hues, not the brand's.
const FORM_KEEP = new Set(["#e8ecf7", "#e2eff6", "#fbf0e1", "#1f3564", "#0b6e99", "#9a5216", "#b9c4e0", "#a8cede", "#e2c49a", "#7c8399"]);
const key = (c) => "#" + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

const white = (c) => c.r > 252 && c.g > 252 && c.b > 252;
const dark = {
  text(c) {
    if (FORMS.text[key(c)]) return rgba(FORMS.text[key(c)], c.a);
    const k = lch(c), h = hue(k);
    if (!h) {
      if (k.L >= 0.9) return null; // already light: words on a dark ground
      if (k.L >= 0.78) return rgba("#8e9bd0", c.a); // words meant to be faint
      return rgba(k.L < 0.36 ? "#eaf0ff" : k.L < 0.46 ? "#dbe2f8" : k.L < 0.58 ? "#c2cdee" : k.L < 0.66 ? "#b4c0e4" : "#a3afda", c.a);
    }
    if (k.L >= 0.76) return null;
    return rgba(HUE[h][0], c.a);
  },
  bg(c, hover, gradient) {
    if (FORMS.bg[key(c)]) return rgba(FORMS.bg[key(c)], c.a);
    const k = lch(c), h = hue(k), a = c.a;
    if (white(c)) return a < 0.45 ? null : rgba("#151e47", a);
    if (!h) {
      if (k.L >= 0.975) return rgba("#101839", a); // wells and the page's own pale grounds: under a card
      if (k.L >= 0.945) return rgba("#1b2657", a);
      if (k.L >= 0.9) return rgba("#26336f", a);
      if (k.L >= 0.78) return rgba("#2c3a74", a);
      if (k.L >= 0.62) return rgba("#44528f", a);
      if (k.L >= 0.42) return null; // mid slate: a dot, a bar
      if (a <= 0.15) return veil(a * 1.6); // a dark wash over white becomes a light wash over navy
      if (a < 0.999) return null; // a scrim stays
      if (c.r === 0x1e && c.g === 0x1b && c.b === 0x4b) return "#26317c";
      return "#3c4a86"; // the solid "ink" button or chip: white words on it
    }
    if (k.L >= 0.935) return rgba(HUE[h][1], a < 1 ? Math.min(1, a * 1.2) : 1);
    if (k.L >= 0.86) return rgba(HUE[h][2], a);
    if (h === "indigo" && k.L < 0.43) return rgba(k.L < 0.3 ? "#1d1746" : "#2a2270", a); // a band, not a button
    if (h === "indigo" && !gradient) return rgba(hover ? "#c9c1ff" : "#a79bff", a); // the accent: navy words on it (below)
    return null; // a solid colour keeps itself
  },
  line(c) {
    if (FORMS.line[key(c)]) return rgba(FORMS.line[key(c)], c.a);
    const k = lch(c), h = hue(k), a = c.a;
    if (white(c)) return a < 0.45 ? null : rgba("#151e47", a); // a white ring is a gap, the card's own colour
    if (!h) {
      if (k.L >= 0.945) return rgba("#26336f", a);
      if (k.L >= 0.88) return rgba("#2c3a74", a);
      if (k.L >= 0.78) return rgba("#44528f", a);
      if (k.L >= 0.55) return rgba("#6e7cb8", a);
      return a < 0.35 ? veil(a * 1.6) : rgba("#c2cdee", a);
    }
    if (k.L >= 0.78) return rgba(HUE[h][3], a);
    if (k.L < 0.6) return rgba(HUE[h][4], a);
    return null;
  },
  shadow(c) {
    const k = lch(c);
    if (white(c)) return c.a > 0.5 ? rgba("#151e47", c.a) : null;
    if (c.a >= 0.9) return dark.line(c); // an inset rule or a ring drawn as a shadow
    if (hue(k) && c.a > 0.3) return rgba("#02040d", c.a * 0.6); // no coloured glow on a dark page
    return null;
  },
};

// Light: the same family. Only the greys (to navy) and the accent's indigo move; status hues stay as they are.
const PLUM = ["#7c2d9e", "#f8effd", "#f0ddfa", "#d9aaf0", "#9333b8"]; // machine output, clear of the accent
function accent(k, hover) {
  return k.L >= 0.955 ? "#f2effe" : k.L >= 0.9 ? "#e4dffd" : k.L >= 0.78 ? "#c9c1ff" : k.L >= 0.65 ? "#a79bff" : k.L >= 0.5 ? (hover ? "#6a5ccb" : "#5449b4") : k.L >= 0.38 ? (hover ? "#6a5ccb" : "#453a99") : null;
}
function plum(k, as) {
  if (as === "text") return k.L >= 0.76 ? null : PLUM[0];
  return k.L >= 0.935 ? PLUM[1] : k.L >= 0.86 ? PLUM[2] : k.L >= 0.72 ? PLUM[3] : PLUM[4];
}
const light = {
  text(c) {
    if (key(c) === "#15803d") return "#147539"; // "Submitted" on the accent tint was 4.4:1
    if (FORM_KEEP.has(key(c))) return null;
    const k = lch(c), h = hue(k), a = c.a;
    if (!h) {
      if (k.L >= 0.9) return null;
      if (k.L >= 0.74) return k.L >= 0.84 ? rgba("#b9c1e3", a) : rgba("#8e9bd0", a);
      return rgba(k.L < 0.36 ? "#0b1130" : k.L < 0.5 ? "#2a3768" : k.L < 0.65 ? "#44528f" : "#53649f", a);
    }
    if (h === "violet") return plum(k, "text") && rgba(plum(k, "text"), a);
    if (h === "green" && k.L > 0.55 && k.L < 0.72) return rgba("#047857", a); // status green as words was 3.1 to 3.7:1 on white
    if (h !== "indigo") return null;
    if (k.L >= 0.78) return null;
    return rgba(k.L >= 0.65 ? "#6a5ccb" : k.L >= 0.5 ? "#5449b4" : k.L >= 0.38 ? "#453a99" : "#161f47", a);
  },
  bg(c, hover) {
    if (FORM_KEEP.has(key(c))) return null;
    const k = lch(c), h = hue(k), a = c.a;
    if (white(c)) return null;
    if (!h) {
      if (k.L >= 0.975) return rgba("#f5f6fd", a);
      if (k.L >= 0.945) return rgba("#eceef9", a);
      if (k.L >= 0.915) return rgba("#e8eaf7", a);
      if (k.L >= 0.88) return rgba("#dde1f3", a);
      if (k.L >= 0.78) return rgba("#cfd5ec", a);
      if (k.L >= 0.62) return rgba("#a9b2d8", a);
      if (k.L >= 0.42) return null;
      if (a < 0.999) return rgba("#0b1130", a);
      return k.L < 0.18 ? "#070b1a" : k.L < 0.3 ? "#0b1130" : "#2a3768";
    }
    if (h === "violet") return rgba(plum(k, "bg"), a);
    if (h !== "indigo") return null;
    return rgba(accent(k, hover) ?? "#0c1229", a);
  },
  line(c) {
    if (FORM_KEEP.has(key(c))) return null;
    const k = lch(c), h = hue(k), a = c.a;
    if (white(c)) return null;
    if (!h) {
      if (k.L >= 0.945) return rgba("#e8eaf7", a);
      if (k.L >= 0.88) return rgba("#cfd5ec", a);
      if (k.L >= 0.78) return rgba("#b9c1e3", a);
      if (k.L >= 0.55) return rgba("#8e9bd0", a);
      return rgba("#0b1130", a);
    }
    if (h === "violet") return rgba(plum(k, "line"), a);
    if (h !== "indigo") return null;
    return rgba(accent(k) ?? "#161f47", a);
  },
  shadow(c) {
    return c.a >= 0.9 ? light.line(c) : null;
  },
};

const ROLE = (prop) =>
  /^(color|caret-color|-webkit-text-fill-color|text-decoration-color|fill)$/.test(prop) ? "text"
  : /^(background|background-color|background-image|--tw-gradient-(from|via|to))$/.test(prop) ? "bg"
  : /^(border(-(top|right|bottom|left|x|y|inline|block)(-(start|end))?)?(-color)?|outline(-color)?|--tw-ring-color|--tw-ring-offset-color|stroke|accent-color|scrollbar-color|filter|--tw-drop-shadow)$/.test(prop) ? "line"
  : /^(box-shadow|--tw-shadow|--tw-shadow-color|--tw-inset-shadow)$/.test(prop) ? "shadow"
  : null;
// a border shorthand that only says a width or a style is not a colour rule
const isColourDecl = (d) => ROLE(d.prop) && !(/^(border(-(top|right|bottom|left))?|outline)$/.test(d.prop) && !/#|rgb|var\(--color|transparent|current/.test(d.value));

const TOKEN = /color-mix\(in \w+, (var\(--color-[\w-]+\)|#[0-9a-fA-F]{3,8}) ([\d.]+)%, transparent\)|#[0-9a-fA-F]{3,8}\b|rgba?\([^()]*\)|lab\([^()]*\)|var\(--color-[\w-]+\)/g;
function recolour(theme, prop, value, hover) {
  // A pressed-in shadow is how the prompt well says "recessed": on a dark ground it must be far stronger to show.
  if (theme === dark && /shadow/.test(prop) && /^inset 0 [1-9]/.test(value)) return value.replace(TOKEN, "#02040da6");
  const map = theme[ROLE(prop)];
  return value.replace(TOKEN, (tok, inner, pct) => {
    const c = tok.startsWith("lab(") ? fromLab(tok) : parse(inner ?? tok);
    if (!c) return tok;
    if (inner) c.a *= pct / 100;
    return map(c, hover, /gradient|background-image/.test(prop)) ?? tok;
  });
}

// ---- collect the utility rules in order; @supports color-mix() overrides its hex fallback, lab() is skipped
const rules = new Map();
root.walkAtRules("layer", (layer) => {
  if (layer.params !== "utilities") return;
  layer.walkRules((rule) => {
    const media = [];
    for (let p = rule.parent; p && p !== layer; p = p.parent) {
      if (p.type === "rule") throw new Error("nested CSS: " + rule.selector);
      if (p.name === "supports") { if (p.params.includes("lab(0%")) return; continue; }
      media.unshift(`@${p.name} ${p.params}`);
    }
    if (rule.selector.includes("data-theme") || media.some((m) => m.includes("print") || m.includes("starting-style"))) return;
    const decls = rule.nodes.filter((d) => d.type === "decl" && isColourDecl(d));
    if (!decls.length) return;
    const key = media.join("|") + "§" + rule.selector;
    const e = rules.get(key) ?? rules.set(key, { media, selector: rule.selector, decls: new Map() }).get(key);
    for (const d of decls) e.decls.set(d.prop, d.value + (d.important ? " !important" : ""));
  });
});

const PAPER = ":where(:not([data-paper], [data-paper] *))";
const scope = (name, sel) => postcss.list.comma(sel).map((s) => { const i = s.search(/(?<!\\)::|(?<!\\):(before|after|placeholder)\b/); return `html[data-theme="${name}"] ${i < 0 ? s + PAPER : s.slice(0, i) + PAPER + s.slice(i)}`; }).join(",\n");

function sheet(name, theme) {
  let out = "", open = [], changed = 0;
  const onAccent = []; // classes that fill with the accent: white words on lavender would be unreadable
  for (const { media, selector, decls } of rules.values()) {
    if (media.join() !== open.join()) { out += "}\n".repeat(open.length); for (const m of media) out += m + " {\n"; open = media; }
    const hover = selector.includes(":hover");
    const body = [...decls].map(([p, v]) => { const n = recolour(theme, p, v, hover); if (n !== v) changed++; return `${p}: ${n};`; }).join(" ");
    if (theme === dark && /background(-color)?: (#a79bff|var\(--accent\))[;\s]/.test(body) && /^\.(\\.|[\w-])+$/.test(selector)) onAccent.push(selector);
    out += `${scope(name, selector)} { ${body} }\n`;
  }
  out += "}\n".repeat(open.length);
  if (onAccent.length) {
    const on = `html[data-theme="${name}"] :is(${onAccent.join(", ")}):not(:disabled)` /* a disabled one keeps its own grey and words */, words = ':is(.text-white, [class*="text-white/"])';
    out += `${on}${words},\n${on} ${words} { color: #070b1a; }\n`;
  }
  console.log(name, "rules", rules.size, "recoloured declarations", changed);
  return out;
}

const HEAD = "/* GENERATED below this line by scripts/gen-dark.mjs from the compiled utilities: change the script or the hand rules above, then run it again. */\n";
const file = new URL("../src/app/dark.css", import.meta.url);
const hand = fs.readFileSync(file, "utf8").split("/* GENERATED below")[0];
fs.writeFileSync(file, hand + HEAD + "@media screen {\n@layer utilities {\n" + sheet("light", light) + sheet("dark", dark) + "}\n}\n");
