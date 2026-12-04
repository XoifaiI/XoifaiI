// Renders the profile dashboard as light and dark SVGs in a Material 3 Expressive style.
//
//   node scripts/build-dashboard.mjs
//
// Every color comes from one seed through Material Color Utilities, so changing
// PROFILE.seed re-themes the whole thing. Edit PROFILE below and rebuild.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import * as fontkit from "fontkit";
import { Hct, SchemeVibrant, MaterialDynamicColors as MDC, argbFromHex, hexFromArgb } from "@material/material-color-utilities";
import { ICONS } from "./icons.mjs";

const PROFILE = {
  displayName: "XoifaiI",
  headline: "Systems Engineering · Cybersecurity · Cryptography",
  tagline: "Building secure, efficient software since Minecraft 1.8 (2014)",
  // Shown as a pill under the tagline. The README links the whole image to the profile.
  contact: { label: "Discord", handle: "xoifail" },
  // The featured project gets the large card on the left; the rest stack on the right.
  // Each description must fit in two lines; the build stops and says so if one doesn't.
  // `hue` turns the card's color around the color wheel from the seed.
  // `shape` is the Material shape that holds the icon: circle, clover, sunny or cookie.
  // `badge` adds a pill with a flame to the card's top right.
  projects: [
    {
      name: "rbx-cryptography",
      icon: "encrypted",
      stack: "Luau",
      badge: "Popular",
      featured: true,
      description: "Hashes, ciphers and signatures in pure Luau, all the way up to post-quantum ML-KEM and ML-DSA.",
      hue: 60,
      shape: "cookie",
    },
    {
      name: "Courier",
      icon: "send",
      stack: "Rust · Luau",
      description: "You write a schema, Courier writes typed Luau that packs every value into as few bits as it can.",
      hue: 0,
      shape: "circle",
    },
    {
      name: "Ledger",
      icon: "database",
      stack: "Luau · TLA+",
      description: "A Roblox datastore with no session locks, built by modelling its invariants in TLA+ first.",
      hue: 300,
      shape: "clover",
    },
    {
      name: "rbx-bench",
      icon: "speed",
      stack: "Luau",
      description: "A Studio plugin for timing functions against each other, with flame graphs for the slow parts.",
      hue: 160,
      shape: "sunny",
    },
  ],
  languages: ["Rust", "C++", "C", "Zig", "Go", "Luau", "Lean", "TLA+", "Java", "Kotlin", "TypeScript", "Python"],
  seed: process.env.SEED || "#3D5AFE",
};

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "assets");
const FONT_FILE = path.join(
  ROOT,
  "node_modules/@fontsource-variable/roboto-flex/files/roboto-flex-latin-wght-normal.woff2",
);
const FONT_DATA = readFileSync(FONT_FILE).toString("base64");

// ---------------------------------------------------------------- color

function palette(seedHex, dark) {
  const scheme = new SchemeVibrant(Hct.fromInt(argbFromHex(seedHex)), dark, 0);
  const role = (name) => hexFromArgb(MDC[name].getArgb(scheme));
  const c = { dark };
  for (const name of ["surface", "surfaceContainerHigh", "onSurface", "secondary"]) {
    c[name] = role(name);
  }

  // The banner is the one place the seed color is used at full strength.
  const p = (t) => hexFromArgb(scheme.primaryPalette.tone(t));
  const t = (tone) => hexFromArgb(scheme.tertiaryPalette.tone(tone));
  c.banner = dark
    ? { bg: p(22), deep: p(12), soft: p(34), low: p(17), accent: t(70), ink: p(90) }
    : { bg: p(92), deep: p(42), soft: p(80), low: p(98), accent: t(70), ink: p(25) };

  // Project cards: same tone and chroma, hue turned around the wheel, so they read as one family.
  const seedHue = Hct.fromInt(argbFromHex(seedHex)).hue;
  const hct = (offset, chroma, tone) => hexFromArgb(Hct.from((seedHue + offset) % 360, chroma, tone).toInt());
  c.card = (offset) => dark
    ? { bg: hct(offset, 40, 26), fg: hct(offset, 16, 92), accent: hct(offset, 60, 80), onAccent: hct(offset, 40, 20) }
    : { bg: hct(offset, 40, 91), fg: hct(offset, 30, 14), accent: hct(offset, 70, 42), onAccent: hct(offset, 30, 98) };
  return c;
}

// ---------------------------------------------------------------- type

const font = fontkit.openSync(FONT_FILE);
const variants = new Map();
function measure(str, size, weight = 400) {
  if (!variants.has(weight)) variants.set(weight, font.getVariation({ wght: weight }));
  const f = variants.get(weight);
  return (f.layout(str).advanceWidth / f.unitsPerEm) * size;
}

function wrap(str, size, weight, maxWidth, maxLines = Infinity) {
  const lines = [];
  let line = "";
  for (const word of str.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next, size, weight) > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    throw new Error(`"${str}" needs ${lines.length} lines at ${size}px; the most that fits is ${maxLines}. Shorten it.`);
  }
  return lines;
}

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function text(x, y, content, { size, weight = 400, fill, anchor, tracking, opacity } = {}) {
  const attrs = [`x="${x}"`, `y="${y}"`, `font-size="${size}"`, `font-weight="${weight}"`, `fill="${fill}"`];
  if (anchor) attrs.push(`text-anchor="${anchor}"`);
  if (tracking) attrs.push(`letter-spacing="${tracking}em"`);
  if (opacity != null) attrs.push(`fill-opacity="${opacity}"`);
  return `<text ${attrs.join(" ")}>${esc(content)}</text>`;
}

function icon(name, cx, cy, size, fill) {
  const s = size / 960;
  return `<path transform="translate(${cx - size / 2} ${cy + size / 2}) scale(${s})" d="${ICONS[name]}" fill="${fill}"/>`;
}

const FONT_CSS = `@font-face { font-family: "Roboto Flex"; src: url(data:font/woff2;base64,${FONT_DATA}) format("woff2"); font-weight: 100 1000; }
text { font-family: "Roboto Flex", "Google Sans", "Segoe UI", system-ui, sans-serif; }`;

// ---------------------------------------------------------------- shapes

// Radial shapes from the Material 3 Expressive set: a circle pushed in and out
// by a cosine. Few deep lobes give the clover; many shallow ones the cookie.
function lobed(cx, cy, r, lobes, depth, rotation = 0) {
  if (!depth) return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const steps = 240;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rr = r * (1 - depth + depth * Math.cos(lobes * (a - rotation)));
    d += `${i ? "L" : "M"}${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`;
  }
  return d + "Z";
}

const SHAPES = {
  circle: (cx, cy, r) => lobed(cx, cy, r, 0, 0),
  clover: (cx, cy, r) => lobed(cx, cy, r * 1.08, 4, 0.18, Math.PI / 4),
  sunny: (cx, cy, r) => lobed(cx, cy, r * 1.04, 8, 0.08),
  cookie: (cx, cy, r) => lobed(cx, cy, r * 1.04, 12, 0.06),
};

// An organic blob: points around an ellipse, pushed in or out by `radii`,
// joined with a closed Catmull–Rom spline.
function blob(cx, cy, rx, ry, radii, rotation = 0) {
  const n = radii.length;
  const pts = radii.map((r, i) => {
    const a = rotation + (i / n) * Math.PI * 2;
    return [cx + rx * r * Math.cos(a), cy + ry * r * Math.sin(a)];
  });
  const at = (i) => pts[(i + n) % n];
  const f = (v) => v.toFixed(2);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ` +
      `${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + "Z";
}

// A rectangle with its own radius per corner: top-left, top-right, bottom-right, bottom-left.
function roundRect(x, y, w, h, [tl, tr, br, bl]) {
  return `M${x + tl} ${y}H${x + w - tr}A${tr} ${tr} 0 0 1 ${x + w} ${y + tr}` +
    `V${y + h - br}A${br} ${br} 0 0 1 ${x + w - br} ${y + h}` +
    `H${x + bl}A${bl} ${bl} 0 0 1 ${x} ${y + h - bl}` +
    `V${y + tl}A${tl} ${tl} 0 0 1 ${x + tl} ${y}Z`;
}

// ---------------------------------------------------------------- layout
//
// Banner across the top, then two staggered columns: the featured project and the
// languages on the left, the other projects as one connected group on the right.

const W = 840, PAD = 16, GAP = 12, LINK = 4;
const R = 32, R_INNER = 8, R_CANVAS = R + PAD;
const FULL = W - PAD * 2;
const COL_L = 412, COL_R = FULL - GAP - COL_L;
const X_L = PAD, X_R = PAD + COL_L + GAP;
const BANNER_H = 268;
const Y_COLS = PAD + BANNER_H + GAP;
const GROUP_ITEM_H = 124;
const FEATURED_H = 226;

const featuredProject = PROFILE.projects.find((p) => p.featured);
const groupProjects = PROFILE.projects.filter((p) => !p.featured);
const COLS_H = groupProjects.length * GROUP_ITEM_H + (groupProjects.length - 1) * LINK;
const LANG_H = COLS_H - FEATURED_H - GAP;
const H = Y_COLS + COLS_H + PAD;

let tileIndex = 0;
function tile(x, y, w, h, radii, fill, body) {
  const id = `t${tileIndex}`;
  const delay = tileIndex++ * 80;
  const shape = roundRect(x, y, w, h, typeof radii === "number" ? [radii, radii, radii, radii] : radii);
  return `<g class="tile" style="animation-delay:${delay}ms">
  <clipPath id="${id}"><path d="${shape}"/></clipPath>
  <path d="${shape}" fill="${fill}"/>
  <g clip-path="url(#${id})">${body}</g>
</g>`;
}

function banner(c) {
  const x = PAD, y = PAD, w = FULL, h = BANNER_H, b = c.banner, mid = x + w / 2;
  return tile(x, y, w, h, R, b.bg, [
    `<path class="drift a" d="${blob(x + 30, y - 20, 200, 130, [1, 0.82, 1.12, 0.92, 1.06, 0.9], 0.3)}" fill="${b.deep}"/>`,
    `<path class="drift b" d="${blob(x + w - 40, y + h / 2 + 30, 240, 210, [1, 0.9, 1.08, 0.86, 1.04, 0.94, 1.1], 0.6)}" fill="${b.soft}"/>`,
    `<path class="drift c" d="${blob(x + w * 0.36, y + h + 80, 250, 130, [1, 0.88, 1.1, 0.95, 1.02], 0.2)}" fill="${b.low}"/>`,
    `<path class="spin" d="${lobed(x + w - 168, y + 46, 20, 8, 0.12)}" fill="${b.accent}"/>`,
    text(mid, y + 122, PROFILE.displayName, { size: 76, weight: 540, fill: b.ink, anchor: "middle", tracking: -0.01 }),
    text(mid, y + 160, PROFILE.headline, { size: 17, weight: 560, fill: b.ink, anchor: "middle", opacity: 0.92 }),
    text(mid, y + 188, PROFILE.tagline, { size: 14, weight: 450, fill: b.ink, anchor: "middle", opacity: 0.75 }),
    ...contact(b, mid, y + 210),
  ].join("\n"));
}

// A pill: chat icon, the service in full weight, a dot, then the handle.
function contact(b, mid, y) {
  const { label, handle } = PROFILE.contact;
  const size = 13.5, gap = 8, iconSize = 17, h = 32;
  const lw = measure(label, size, 650), hw = measure(handle, size, 480);
  const w = 14 + iconSize + gap + lw + gap + 4 + gap + hw + 16, x = mid - w / 2;
  let cx = x + 14;
  const out = [
    `<rect x="${x.toFixed(2)}" y="${y}" width="${w.toFixed(2)}" height="${h}" rx="${h / 2}" fill="${b.ink}" fill-opacity="0.1"/>`,
    icon("forum", cx + iconSize / 2, y + h / 2, iconSize, b.ink),
  ];
  cx += iconSize + gap;
  out.push(text(cx.toFixed(2), y + 21, label, { size, weight: 650, fill: b.ink }));
  cx += lw + gap;
  out.push(`<circle cx="${(cx + 2).toFixed(2)}" cy="${y + h / 2}" r="2" fill="${b.ink}" fill-opacity="0.5"/>`);
  cx += 4 + gap;
  out.push(text(cx.toFixed(2), y + 21, handle, { size, weight: 480, fill: b.ink, opacity: 0.85 }));
  return out;
}

function badge(k, label, right, y) {
  if (!label) return [];
  const bw = 10 + 16 + 5 + measure(label, 12.5, 620) + 12, bx = right - bw;
  return [
    `<rect x="${bx.toFixed(2)}" y="${y}" width="${bw.toFixed(2)}" height="26" rx="13" fill="${k.accent}" fill-opacity="0.16"/>`,
    icon("local_fire_department", bx + 18, y + 13, 16, k.accent),
    text((bx + 31).toFixed(2), y + 17.5, label, { size: 12.5, weight: 620, fill: k.fg }),
  ];
}

function featured(c, p) {
  const x = X_L, y = Y_COLS, w = COL_L, h = FEATURED_H, k = c.card(p.hue);
  const desc = wrap(p.description, 15, 420, w - 52, 2);
  return tile(x, y, w, h, R, k.bg, [
    `<path class="spin slow" d="${SHAPES.sunny(x + w - 10, y + h + 10, 110)}" fill="${k.accent}" fill-opacity="0.12"/>`,
    `<path class="spin" d="${SHAPES[p.shape](x + 62, y + 62, 36)}" fill="${k.accent}"/>`,
    icon(p.icon, x + 62, y + 62, 32, k.onAccent),
    ...badge(k, p.badge, x + w - 24, y + 24),
    text(x + 26, y + 128, p.name, { size: 28, weight: 700, fill: k.fg, tracking: -0.015 }),
    ...desc.map((line, j) => text(x + 26, y + 156 + j * 21, line, { size: 15, weight: 420, fill: k.fg, opacity: 0.86 })),
    `<circle cx="${x + 31}" cy="${y + h - 28.5}" r="4.5" fill="${k.accent}"/>`,
    text(x + 43, y + h - 24, p.stack, { size: 12.5, weight: 560, fill: k.fg, opacity: 0.8 }),
  ].join("\n"));
}

// The non-featured projects as one connected group: outer corners round, inner corners tight.
function group(c, projects) {
  return projects.map((p, i) => {
    const x = X_R, y = Y_COLS + i * (GROUP_ITEM_H + LINK), w = COL_R, h = GROUP_ITEM_H, k = c.card(p.hue);
    const first = i === 0, last = i === projects.length - 1;
    const radii = [first ? R : R_INNER, first ? R : R_INNER, last ? R : R_INNER, last ? R : R_INNER];
    const desc = wrap(p.description, 14, 420, w - 48, 2);
    return tile(x, y, w, h, radii, k.bg, [
      `<path d="${SHAPES[p.shape](x + 42, y + 40, 19)}" fill="${k.accent}"/>`,
      icon(p.icon, x + 42, y + 40, 20, k.onAccent),
      text(x + 72, y + 47, p.name, { size: 19, weight: 680, fill: k.fg, tracking: -0.01 }),
      text(x + w - 24, y + 46, p.stack, { size: 12, weight: 560, fill: k.fg, anchor: "end", opacity: 0.7 }),
      ...badge(k, p.badge, x + w - 24, y + 22),
      ...desc.map((line, j) => text(x + 24, y + 82 + j * 20, line, { size: 14, weight: 420, fill: k.fg, opacity: 0.85 })),
    ].join("\n"));
  }).join("\n");
}

// Supporting content sits on a calm, neutral surface; the seed color stays in the banner.
function languages(c) {
  const x = X_L, y = Y_COLS + FEATURED_H + GAP, w = COL_L, h = LANG_H;
  const size = 15, weight = 560, sep = 18, lineH = 26, left = x + 26, maxRight = x + w - 26;

  const flow = (right) => {
    const lines = [[]];
    let cx = left;
    for (const name of PROFILE.languages) {
      const nw = measure(name, size, weight);
      if (lines.at(-1).length && cx + sep + nw > right) { lines.push([]); cx = left; }
      else if (lines.at(-1).length) cx += sep;
      lines.at(-1).push({ name, x: cx });
      cx += nw;
    }
    return lines;
  };
  // Use the narrowest width that still needs no more lines, so the lines come out even.
  const count = flow(maxRight).length;
  let right = maxRight;
  while (right > left + 40 && flow(right - 4).length === count) right -= 4;
  const lines = flow(right);

  const firstBaseline = y + 72;
  if (firstBaseline + (lines.length - 1) * lineH > y + h - 18) {
    throw new Error("The language list does not fit its card. Shorten it.");
  }

  const out = [];
  lines.forEach((row, r) => {
    const by = firstBaseline + r * lineH;
    row.forEach((item, i) => {
      if (i) out.push(`<circle cx="${(item.x - sep / 2).toFixed(2)}" cy="${by - 5}" r="2" fill="${c.secondary}" fill-opacity="0.7"/>`);
      out.push(text(item.x.toFixed(2), by, item.name, { size, weight, fill: c.onSurface }));
    });
  });

  return tile(x, y, w, h, R, c.surfaceContainerHigh, [
    `<path class="spin slow" d="${SHAPES.clover(x + w - 18, y + 20, 54)}" fill="${c.secondary}" fill-opacity="0.12"/>`,
    text(left, y + 40, "Languages", { size: 16, weight: 650, fill: c.onSurface }),
    ...out,
  ].join("\n"));
}

// ---------------------------------------------------------------- document

function render(dark) {
  tileIndex = 0;
  const c = palette(PROFILE.seed, dark);
  const title = `${PROFILE.displayName}: ${PROFILE.headline}`;
  const desc = `${PROFILE.tagline}. Projects: ${PROFILE.projects.map((p) => `${p.name}: ${p.description}`).join(" ")} ` +
    `Languages: ${PROFILE.languages.join(", ")}.`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">
<title id="title">${esc(title)}</title>
<desc id="desc">${esc(desc)}</desc>
<style>
${FONT_CSS}
.tile { animation: rise 700ms cubic-bezier(0.2, 0, 0, 1) both; }
.drift { animation: drift 14s ease-in-out infinite alternate; }
.drift.b { animation-duration: 18s; animation-direction: alternate-reverse; }
.drift.c { animation-duration: 16s; }
.spin { transform-box: fill-box; transform-origin: center; animation: spin 40s linear infinite; }
.spin.slow { animation-duration: 90s; }
@keyframes rise { from { opacity: 0; transform: translateY(10px); } }
@keyframes drift { to { transform: translate(10px, -8px); } }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
</style>
<rect width="${W}" height="${H}" rx="${R_CANVAS}" fill="${c.surface}"/>
${banner(c)}
${featured(c, featuredProject)}
${languages(c)}
${group(c, groupProjects)}
</svg>
`;
}

mkdirSync(OUT_DIR, { recursive: true });
for (const dark of [false, true]) {
  writeFileSync(path.join(OUT_DIR, `dashboard-${dark ? "dark" : "light"}.svg`), render(dark));
}
console.log(`wrote dashboard to ${path.relative(ROOT, OUT_DIR)}/`);
