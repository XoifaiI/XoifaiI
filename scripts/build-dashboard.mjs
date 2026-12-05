/*
  Dashboard: draws the profile README's images from profile.mjs, each in light and dark, and
  writes the README that shows them.

  GitHub allows one link per image and strips all CSS, so every card that links somewhere is
  its own image, and the README can only place images in rows. The banner links to the contact
  and each project card to its repo. Projects go two to a row, a wide and a narrow card whose
  facing corners are tight so the pair reads as one group; the wide side alternates by row.

  Images in a row sit with no whitespace between them, and their width attributes are their
  share of the full width, so a row fills the line exactly. Each card's image carries half the
  gap of its pair as transparent space on the inner side, and every image after the banner
  starts with a transparent strip stackGap tall, which together with the space GitHub leaves
  under each line of images makes the gap between rows.

  Every color comes from profile.seed through the vibrant scheme of Material Color Utilities.
  Only the banner uses the seed at full strength. Each project card turns the hue by its own
  amount at a tone and chroma all cards share, and the languages card sits on a neutral surface.

  Each standard card carries a large faint copy of its shape over its bottom-right corner. The
  languages card repeats the last project's copy over its top-right corner, mirrored across the
  gap, so the two cards that meet there share one shape.

  Usage:
    npm run build
*/

import { writeFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Hct, SchemeVibrant, MaterialDynamicColors, argbFromHex, hexFromArgb } from "@material/material-color-utilities";
import { profile } from "../profile.mjs";
import { icons } from "./icons.mjs";
import { shapes, lobedCircle, blob, roundedRect } from "./shapes.mjs";
import { fontCss, escapeXml, measure, wrap, text } from "./typography.mjs";

const assetsDirectory = fileURLToPath(new URL("../assets/", import.meta.url));
const readmeFile = fileURLToPath(new URL("../README.md", import.meta.url));
const assetsUrl = `https://raw.githubusercontent.com/${profile.login}/${profile.login}/main/assets`;

const width = 808;
const pairGap = 4;
const stackGap = 8;
const radius = 32;
const innerRadius = 8;
const wideWidth = 500;
const narrowWidth = width - pairGap - wideWidth;
const animationStagger = 80;

const bannerHeight = 268;
const featuredRowHeight = 236;
const rowHeight = 172;

function checkProfile() {
  const featured = profile.projects.filter((project) => project.featured);
  if (featured.length > 1) {
    throw new Error(`profile.mjs marks ${featured.length} projects as featured. Mark one at most.`);
  }
  if (featured.length === 1 && !profile.projects[0].featured) {
    throw new Error(`${featured[0].name} is featured but not first in profile.mjs. Move it first; only the first card is wide enough for the featured style.`);
  }
  for (const project of profile.projects) {
    if (!/^[\w.-]+\/[\w.-]+$/.test(project.repo ?? "")) {
      throw new Error(`${project.name} needs a repo written as owner/name, got "${project.repo}".`);
    }
    if (!shapes[project.shape]) {
      throw new Error(`${project.name} has no shape called "${project.shape}". Use one of: ${Object.keys(shapes).join(", ")}.`);
    }
    if (!icons[project.icon]) {
      throw new Error(`${project.name} has no icon called "${project.icon}". Add it to scripts/icons.mjs.`);
    }
  }
}

function themeColors(isDark) {
  const seed = Hct.fromInt(argbFromHex(profile.seed));
  const scheme = new SchemeVibrant(seed, isDark, 0);
  const role = (dynamicColor) => hexFromArgb(dynamicColor.getArgb(scheme));
  const primaryTone = (tone) => hexFromArgb(scheme.primaryPalette.tone(tone));
  const tertiaryTone = (tone) => hexFromArgb(scheme.tertiaryPalette.tone(tone));
  const turnedHue = (degrees, chroma, tone) => hexFromArgb(Hct.from((seed.hue + degrees) % 360, chroma, tone).toInt());

  const banner = isDark
    ? { background: primaryTone(22), darkBlob: primaryTone(12), lightBlob: primaryTone(34), bottomBlob: primaryTone(17), accent: tertiaryTone(70), foreground: primaryTone(90) }
    : { background: primaryTone(92), darkBlob: primaryTone(42), lightBlob: primaryTone(80), bottomBlob: primaryTone(98), accent: tertiaryTone(70), foreground: primaryTone(25) };

  const card = (degrees) => isDark
    ? { background: turnedHue(degrees, 40, 26), foreground: turnedHue(degrees, 16, 92), accent: turnedHue(degrees, 60, 80), onAccent: turnedHue(degrees, 40, 20) }
    : { background: turnedHue(degrees, 40, 91), foreground: turnedHue(degrees, 30, 14), accent: turnedHue(degrees, 70, 42), onAccent: turnedHue(degrees, 30, 98) };

  return {
    surfaceContainerHigh: role(MaterialDynamicColors.surfaceContainerHigh),
    onSurface: role(MaterialDynamicColors.onSurface),
    secondary: role(MaterialDynamicColors.secondary),
    banner,
    card,
  };
}

function drawIcon(name, centerX, centerY, size, fill) {
  const scale = size / 960;
  return `<path transform="translate(${centerX - size / 2} ${centerY + size / 2}) scale(${scale})" d="${icons[name]}" fill="${fill}"/>`;
}

function drawTile(index, outline, fill, content) {
  return `<g class="tile" style="animation-delay:${index * animationStagger}ms">
  <clipPath id="tile"><path d="${outline}"/></clipPath>
  <path d="${outline}" fill="${fill}"/>
  <g clip-path="url(#tile)">${content.join("\n")}</g>
</g>`;
}

const allCorners = (size) => [size, size, size, size];

function contactPill(colors, centerX, y) {
  const { label, handle } = profile.contact;
  const size = 13.5;
  const spacing = 8;
  const iconSize = 17;
  const height = 32;
  const labelWidth = measure(label, size, 650);
  const handleWidth = measure(handle, size, 480);
  const pillWidth = 14 + iconSize + spacing + labelWidth + spacing + 4 + spacing + handleWidth + 16;
  const left = centerX - pillWidth / 2;

  const iconX = left + 14;
  const labelX = iconX + iconSize + spacing;
  const dotX = labelX + labelWidth + spacing;
  const handleX = dotX + 4 + spacing;

  return [
    `<rect x="${left.toFixed(2)}" y="${y}" width="${pillWidth.toFixed(2)}" height="${height}" rx="${height / 2}" fill="${colors.foreground}" fill-opacity="0.1"/>`,
    drawIcon("forum", iconX + iconSize / 2, y + height / 2, iconSize, colors.foreground),
    text(labelX.toFixed(2), y + 21, label, { size, weight: 650, fill: colors.foreground }),
    `<circle cx="${(dotX + 2).toFixed(2)}" cy="${y + height / 2}" r="2" fill="${colors.foreground}" fill-opacity="0.5"/>`,
    text(handleX.toFixed(2), y + 21, handle, { size, weight: 480, fill: colors.foreground, opacity: 0.85 }),
  ];
}

function drawBanner(colors, index) {
  const banner = colors.banner;
  const centerX = width / 2;
  return drawTile(index, roundedRect(0, 0, width, bannerHeight, allCorners(radius)), banner.background, [
    `<path class="drift" d="${blob(30, -20, 200, 130, [1, 0.82, 1.12, 0.92, 1.06, 0.9], 0.3)}" fill="${banner.darkBlob}"/>`,
    `<path class="drift drift-reverse" d="${blob(width - 40, bannerHeight / 2 + 30, 240, 210, [1, 0.9, 1.08, 0.86, 1.04, 0.94, 1.1], 0.6)}" fill="${banner.lightBlob}"/>`,
    `<path class="drift drift-slow" d="${blob(width * 0.36, bannerHeight + 80, 250, 130, [1, 0.88, 1.1, 0.95, 1.02], 0.2)}" fill="${banner.bottomBlob}"/>`,
    `<path class="spin" d="${lobedCircle(width - 168, 46, 20, 8, 0.12)}" fill="${banner.accent}"/>`,
    text(centerX, 122, profile.displayName, { size: 76, weight: 540, fill: banner.foreground, anchor: "middle", tracking: -0.01 }),
    text(centerX, 160, profile.headline, { size: 17, weight: 560, fill: banner.foreground, anchor: "middle", opacity: 0.92 }),
    text(centerX, 188, profile.tagline, { size: 14, weight: 450, fill: banner.foreground, anchor: "middle", opacity: 0.75 }),
    ...contactPill(banner, centerX, 210),
  ]);
}

function flameBadge(colors, label, right, y) {
  if (!label) {
    return [];
  }

  const badgeWidth = 10 + 16 + 5 + measure(label, 12.5, 620) + 12;
  const left = right - badgeWidth;
  return [
    `<rect x="${left.toFixed(2)}" y="${y}" width="${badgeWidth.toFixed(2)}" height="26" rx="13" fill="${colors.accent}" fill-opacity="0.16"/>`,
    drawIcon("local_fire_department", left + 18, y + 13, 16, colors.accent),
    text((left + 31).toFixed(2), y + 17.5, label, { size: 12.5, weight: 620, fill: colors.foreground }),
  ];
}

function stackLine(card, x, baseline, stack) {
  return [
    `<circle cx="${x + 5}" cy="${baseline - 4.5}" r="4.5" fill="${card.accent}"/>`,
    text(x + 17, baseline, stack, { size: 12.5, weight: 560, fill: card.foreground, opacity: 0.8 }),
  ];
}

function featuredContent(card, project, x, y, cardWidth, cardHeight) {
  const descriptionLines = wrap(project.description, 15, 420, cardWidth - 52, 2);
  return [
    `<path class="spin spin-slow" d="${shapes.sunny(x + cardWidth - 10, y + cardHeight + 10, 110)}" fill="${card.accent}" fill-opacity="0.12"/>`,
    `<path class="spin" d="${shapes[project.shape](x + 62, y + 62, 36)}" fill="${card.accent}"/>`,
    drawIcon(project.icon, x + 62, y + 62, 32, card.onAccent),
    ...flameBadge(card, project.badge, x + cardWidth - 24, y + 24),
    text(x + 26, y + 128, project.name, { size: 28, weight: 700, fill: card.foreground, tracking: -0.015 }),
    ...descriptionLines.map((line, index) =>
      text(x + 26, y + 156 + index * 21, line, { size: 15, weight: 420, fill: card.foreground, opacity: 0.86 })),
    ...stackLine(card, x + 26, y + cardHeight - 24, project.stack),
  ];
}

function cornerShape(shapeName, centerX, centerY, fill) {
  return `<path class="spin spin-slow" d="${shapes[shapeName](centerX, centerY, 64)}" fill="${fill}" fill-opacity="0.12"/>`;
}

function standardContent(card, project, x, y, cardWidth, cardHeight) {
  const firstBaseline = 82;
  const lineHeight = 20;
  const stackBaseline = cardHeight - 22;
  const maxLines = Math.floor((stackBaseline - 22 - firstBaseline) / lineHeight) + 1;
  const descriptionLines = wrap(project.description, 14, 420, cardWidth - 48, maxLines);
  return [
    cornerShape(project.shape, x + cardWidth - 14, y + cardHeight + 4, card.accent),
    `<path d="${shapes[project.shape](x + 42, y + 40, 19)}" fill="${card.accent}"/>`,
    drawIcon(project.icon, x + 42, y + 40, 20, card.onAccent),
    text(x + 72, y + 47, project.name, { size: 19, weight: 680, fill: card.foreground, tracking: -0.01 }),
    ...flameBadge(card, project.badge, x + cardWidth - 24, y + 22),
    ...descriptionLines.map((line, index) =>
      text(x + 24, y + firstBaseline + index * lineHeight, line, { size: 14, weight: 420, fill: card.foreground, opacity: 0.85 })),
    ...stackLine(card, x + 24, y + stackBaseline, project.stack),
  ];
}

function projectImage(project, side, cardWidth, cardHeight) {
  const halfGap = side === "full" ? 0 : pairGap / 2;
  const cardX = side === "right" ? halfGap : 0;
  const corners = {
    left: [radius, innerRadius, innerRadius, radius],
    right: [innerRadius, radius, radius, innerRadius],
    full: allCorners(radius),
  }[side];

  return {
    name: project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    link: `https://github.com/${project.repo}`,
    title: `${project.name}: ${project.description} ${project.stack}.`,
    imageWidth: cardWidth + halfGap,
    imageHeight: cardHeight + stackGap,
    draw: (colors, index) => {
      const card = colors.card(project.hue);
      const drawContent = project.featured ? featuredContent : standardContent;
      return drawTile(index, roundedRect(cardX, stackGap, cardWidth, cardHeight, corners), card.background,
        drawContent(card, project, cardX, stackGap, cardWidth, cardHeight));
    },
  };
}

function projectRows() {
  const rows = [];
  for (let start = 0; start < profile.projects.length; start += 2) {
    const pair = profile.projects.slice(start, start + 2);
    const height = pair.some((project) => project.featured) ? featuredRowHeight : rowHeight;
    if (pair.length === 1) {
      rows.push([projectImage(pair[0], "full", width, height)]);
      continue;
    }

    const isWideFirst = rows.length % 2 === 0;
    const [leftWidth, rightWidth] = isWideFirst ? [wideWidth, narrowWidth] : [narrowWidth, wideWidth];
    rows.push([projectImage(pair[0], "left", leftWidth, height), projectImage(pair[1], "right", rightWidth, height)]);
  }
  return rows;
}

function flowLanguages(left, right, size, weight, separator) {
  const lines = [[]];
  let cursor = left;
  for (const name of profile.languages) {
    const nameWidth = measure(name, size, weight);
    const line = lines.at(-1);
    if (line.length > 0 && cursor + separator + nameWidth > right) {
      lines.push([]);
      cursor = left;
    } else if (line.length > 0) {
      cursor += separator;
    }
    lines.at(-1).push({ name, x: cursor });
    cursor += nameWidth;
  }
  return lines;
}

const languageStyle = { size: 15, weight: 560, separator: 18, lineHeight: 26, left: 26, firstBaseline: 72, bottomPadding: 32 };

function balancedLanguageLines() {
  const { size, weight, separator, left } = languageStyle;
  const widestRight = width - left;
  const lineCount = flowLanguages(left, widestRight, size, weight, separator).length;
  let right = widestRight;
  while (right > left + 40 && flowLanguages(left, right - 4, size, weight, separator).length === lineCount) {
    right -= 4;
  }
  return flowLanguages(left, right, size, weight, separator);
}

const languageLines = balancedLanguageLines();
const languagesHeight = languageStyle.firstBaseline + (languageLines.length - 1) * languageStyle.lineHeight + languageStyle.bottomPadding;

function drawLanguages(colors, index) {
  const { size, weight, separator, lineHeight, left } = languageStyle;
  const y = stackGap;
  const firstBaseline = y + languageStyle.firstBaseline;
  const lines = languageLines;

  const content = [
    cornerShape(profile.projects.at(-1).shape, width - 14, y - 4, colors.secondary),
    text(left, y + 40, "Languages", { size: 16, weight: 650, fill: colors.onSurface }),
  ];
  lines.forEach((line, lineIndex) => {
    const baseline = firstBaseline + lineIndex * lineHeight;
    line.forEach((language, position) => {
      if (position > 0) {
        content.push(`<circle cx="${(language.x - separator / 2).toFixed(2)}" cy="${baseline - 5}" r="2" fill="${colors.secondary}" fill-opacity="0.7"/>`);
      }
      content.push(text(language.x.toFixed(2), baseline, language.name, { size, weight, fill: colors.onSurface }));
    });
  });

  return drawTile(index, roundedRect(0, y, width, languagesHeight, allCorners(radius)), colors.surfaceContainerHigh, content);
}

function svgDocument(imageWidth, imageHeight, title, content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${imageWidth}" height="${imageHeight}" viewBox="0 0 ${imageWidth} ${imageHeight}" role="img" aria-labelledby="title">
<title id="title">${escapeXml(title)}</title>
<style>
${fontCss}
.tile { animation: rise 700ms cubic-bezier(0.2, 0, 0, 1) both; }
.drift { animation: drift 14s ease-in-out infinite alternate; }
.drift-reverse { animation-duration: 18s; animation-direction: alternate-reverse; }
.drift-slow { animation-duration: 16s; }
.spin { transform-box: fill-box; transform-origin: center; animation: spin 40s linear infinite; }
.spin-slow { animation-duration: 90s; }
@keyframes rise { from { opacity: 0; transform: translateY(10px); } }
@keyframes drift { to { transform: translate(10px, -8px); } }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
</style>
${content}
</svg>
`;
}

checkProfile();

const rows = [
  [{
    name: "banner",
    link: profile.contact.url,
    title: `${profile.displayName}: ${profile.headline}. ${profile.tagline}. ${profile.contact.label}: ${profile.contact.handle}.`,
    imageWidth: width,
    imageHeight: bannerHeight,
    draw: drawBanner,
  }],
  ...projectRows(),
  [{
    name: "languages",
    title: `Languages: ${profile.languages.join(", ")}.`,
    imageWidth: width,
    imageHeight: languagesHeight + stackGap,
    draw: drawLanguages,
  }],
];
const images = rows.flat();

function readmeImage(image) {
  const share = Math.floor((image.imageWidth / width) * 10000) / 100;
  const picture = `<picture>` +
    `<source media="(prefers-color-scheme: dark)" srcset="${assetsUrl}/${image.name}-dark.svg">` +
    `<img alt="${escapeXml(image.title)}" src="${assetsUrl}/${image.name}-light.svg" width="${share}%">` +
    `</picture>`;
  if (!image.link) {
    return picture;
  }
  return `<a href="${image.link}">${picture}</a>`;
}

function readme() {
  const lines = rows.map((row) => row.map(readmeImage).join(""));
  return `<!-- Written by \`npm run build\` from profile.mjs. Edit that file, not this one. -->
<div align="center">

${lines.join("\n")}

</div>
`;
}

mkdirSync(assetsDirectory, { recursive: true });
for (const file of readdirSync(assetsDirectory)) {
  if (file.endsWith(".svg")) {
    rmSync(`${assetsDirectory}${file}`);
  }
}
for (const isDark of [false, true]) {
  const colors = themeColors(isDark);
  images.forEach((image, index) => {
    const file = `${assetsDirectory}${image.name}-${isDark ? "dark" : "light"}.svg`;
    writeFileSync(file, svgDocument(image.imageWidth, image.imageHeight, image.title, image.draw(colors, index)));
  });
}
writeFileSync(readmeFile, readme());
console.log(`Wrote ${images.length * 2} images to assets/ and README.md.`);
