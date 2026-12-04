/*
  Dashboard: draws the profile README's two images from profile.mjs, each in light and dark,
  and writes the README that shows them.

  GitHub allows one link per image, which is why there are two: the banner links to the
  contact and the projects link to the repositories tab. Both are cropped from one layout by
  their viewBox. The projects image starts with a transparent strip stackGap tall, so the
  space GitHub leaves between two images adds up to the gap between tiles.

  Every color comes from profile.seed through the vibrant scheme of Material Color Utilities.
  Only the banner uses the seed at full strength. Each project card turns the hue by its own
  amount at a tone and chroma all cards share, and the languages card sits on a neutral surface.

  Usage:
    npm run build
*/

import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Hct, SchemeVibrant, MaterialDynamicColors, argbFromHex, hexFromArgb } from "@material/material-color-utilities";
import { profile } from "../profile.mjs";
import { icons } from "./icons.mjs";
import { shapes, lobedCircle, blob, roundedRect } from "./shapes.mjs";
import { fontCss, escapeXml, measure, wrap, text } from "./typography.mjs";

const assetsDirectory = fileURLToPath(new URL("../assets/", import.meta.url));
const readmeFile = fileURLToPath(new URL("../README.md", import.meta.url));
const assetsUrl = `https://raw.githubusercontent.com/${profile.login}/${profile.login}/main/assets`;
const repositoriesUrl = `https://github.com/${profile.login}?tab=repositories`;

const width = 808;
const gap = 12;
const groupGap = 4;
const stackGap = 8;
const radius = 32;
const innerRadius = 8;
const animationStagger = 80;

const bannerHeight = 268;
const leftWidth = 412;
const rightWidth = width - gap - leftWidth;
const rightX = leftWidth + gap;
const columnsY = bannerHeight + gap;
const featuredHeight = 226;
const groupCardHeight = 124;

function checkProfile() {
  const featured = profile.projects.filter((project) => project.featured);
  if (featured.length !== 1) {
    throw new Error(`profile.mjs marks ${featured.length} projects as featured. Mark exactly one; it gets the large card.`);
  }
  for (const project of profile.projects) {
    if (!shapes[project.shape]) {
      throw new Error(`${project.name} has no shape called "${project.shape}". Use one of: ${Object.keys(shapes).join(", ")}.`);
    }
    if (!icons[project.icon]) {
      throw new Error(`${project.name} has no icon called "${project.icon}". Add it to scripts/icons.mjs.`);
    }
  }
}

checkProfile();

const featuredProject = profile.projects.find((project) => project.featured);
const groupProjects = profile.projects.filter((project) => !project.featured);
const columnsHeight = groupProjects.length * groupCardHeight + (groupProjects.length - 1) * groupGap;
const languagesHeight = columnsHeight - featuredHeight - gap;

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

function tile(x, y, tileWidth, tileHeight, corners, fill, content) {
  return { outline: roundedRect(x, y, tileWidth, tileHeight, corners), fill, content };
}

function drawTiles(tiles, firstIndex) {
  return tiles.map((current, offset) => {
    const index = firstIndex + offset;
    return `<g class="tile" style="animation-delay:${index * animationStagger}ms">
  <clipPath id="tile${index}"><path d="${current.outline}"/></clipPath>
  <path d="${current.outline}" fill="${current.fill}"/>
  <g clip-path="url(#tile${index})">${current.content.join("\n")}</g>
</g>`;
  }).join("\n");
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

function bannerTile(colors) {
  const banner = colors.banner;
  const centerX = width / 2;
  return tile(0, 0, width, bannerHeight, allCorners(radius), banner.background, [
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

function featuredTile(colors, project) {
  const card = colors.card(project.hue);
  const y = columnsY;
  const descriptionLines = wrap(project.description, 15, 420, leftWidth - 52, 2);

  return tile(0, y, leftWidth, featuredHeight, allCorners(radius), card.background, [
    `<path class="spin spin-slow" d="${shapes.sunny(leftWidth - 10, y + featuredHeight + 10, 110)}" fill="${card.accent}" fill-opacity="0.12"/>`,
    `<path class="spin" d="${shapes[project.shape](62, y + 62, 36)}" fill="${card.accent}"/>`,
    drawIcon(project.icon, 62, y + 62, 32, card.onAccent),
    ...flameBadge(card, project.badge, leftWidth - 24, y + 24),
    text(26, y + 128, project.name, { size: 28, weight: 700, fill: card.foreground, tracking: -0.015 }),
    ...descriptionLines.map((line, index) =>
      text(26, y + 156 + index * 21, line, { size: 15, weight: 420, fill: card.foreground, opacity: 0.86 })),
    `<circle cx="31" cy="${y + featuredHeight - 28.5}" r="4.5" fill="${card.accent}"/>`,
    text(43, y + featuredHeight - 24, project.stack, { size: 12.5, weight: 560, fill: card.foreground, opacity: 0.8 }),
  ]);
}

function groupTiles(colors, projects) {
  return projects.map((project, index) => {
    const card = colors.card(project.hue);
    const y = columnsY + index * (groupCardHeight + groupGap);
    const top = index === 0 ? radius : innerRadius;
    const bottom = index === projects.length - 1 ? radius : innerRadius;
    const descriptionLines = wrap(project.description, 14, 420, rightWidth - 48, 2);

    return tile(rightX, y, rightWidth, groupCardHeight, [top, top, bottom, bottom], card.background, [
      `<path d="${shapes[project.shape](rightX + 42, y + 40, 19)}" fill="${card.accent}"/>`,
      drawIcon(project.icon, rightX + 42, y + 40, 20, card.onAccent),
      text(rightX + 72, y + 47, project.name, { size: 19, weight: 680, fill: card.foreground, tracking: -0.01 }),
      text(rightX + rightWidth - 24, y + 46, project.stack, { size: 12, weight: 560, fill: card.foreground, anchor: "end", opacity: 0.7 }),
      ...flameBadge(card, project.badge, rightX + rightWidth - 24, y + 22),
      ...descriptionLines.map((line, lineIndex) =>
        text(rightX + 24, y + 82 + lineIndex * 20, line, { size: 14, weight: 420, fill: card.foreground, opacity: 0.85 })),
    ]);
  });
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

function languagesTile(colors) {
  const y = columnsY + featuredHeight + gap;
  const size = 15;
  const weight = 560;
  const separator = 18;
  const lineHeight = 26;
  const left = 26;
  const widestRight = leftWidth - 26;
  const firstBaseline = y + 72;

  const lineCount = flowLanguages(left, widestRight, size, weight, separator).length;
  let right = widestRight;
  while (right > left + 40 && flowLanguages(left, right - 4, size, weight, separator).length === lineCount) {
    right -= 4;
  }
  const lines = flowLanguages(left, right, size, weight, separator);

  if (firstBaseline + (lines.length - 1) * lineHeight > y + languagesHeight - 18) {
    throw new Error(`The ${profile.languages.length} languages take ${lines.length} lines and the card has room for fewer. Shorten the list in profile.mjs.`);
  }

  const content = [
    `<path class="spin spin-slow" d="${shapes.clover(leftWidth - 18, y + 20, 54)}" fill="${colors.secondary}" fill-opacity="0.12"/>`,
    text(left, y + 40, "Languages", { size: 16, weight: 650, fill: colors.onSurface }),
  ];
  lines.forEach((line, lineIndex) => {
    const baseline = firstBaseline + lineIndex * lineHeight;
    line.forEach((language, index) => {
      if (index > 0) {
        content.push(`<circle cx="${(language.x - separator / 2).toFixed(2)}" cy="${baseline - 5}" r="2" fill="${colors.secondary}" fill-opacity="0.7"/>`);
      }
      content.push(text(language.x.toFixed(2), baseline, language.name, { size, weight, fill: colors.onSurface }));
    });
  });

  return tile(0, y, leftWidth, languagesHeight, allCorners(radius), colors.surfaceContainerHigh, content);
}

function svgDocument([viewX, viewY, viewWidth, viewHeight], title, content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${viewWidth}" height="${viewHeight}" viewBox="${viewX} ${viewY} ${viewWidth} ${viewHeight}" role="img" aria-labelledby="title">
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

const images = [
  {
    name: "banner",
    link: profile.contact.url,
    title: `${profile.displayName}: ${profile.headline}. ${profile.tagline}. ${profile.contact.label}: ${profile.contact.handle}.`,
    viewBox: [0, 0, width, bannerHeight],
    draw: (colors) => drawTiles([bannerTile(colors)], 0),
  },
  {
    name: "projects",
    link: repositoriesUrl,
    title: `Projects: ${profile.projects.map((project) => `${project.name}: ${project.description}`).join(" ")} ` +
      `Languages: ${profile.languages.join(", ")}.`,
    viewBox: [0, columnsY - stackGap, width, columnsHeight + stackGap],
    draw: (colors) => drawTiles([featuredTile(colors, featuredProject), languagesTile(colors), ...groupTiles(colors, groupProjects)], 1),
  },
];

function readme() {
  const linkedImages = images.map((image) =>
    `<a href="${image.link}"><picture>` +
    `<source media="(prefers-color-scheme: dark)" srcset="${assetsUrl}/${image.name}-dark.svg">` +
    `<img alt="${escapeXml(image.title)}" src="${assetsUrl}/${image.name}-light.svg" width="100%">` +
    `</picture></a>`);

  return `<!-- Written by \`npm run build\` from profile.mjs. Edit that file, not this one. -->
<div align="center">

${linkedImages.join("\n")}

</div>
`;
}

mkdirSync(assetsDirectory, { recursive: true });
for (const isDark of [false, true]) {
  const colors = themeColors(isDark);
  for (const image of images) {
    const file = `${assetsDirectory}${image.name}-${isDark ? "dark" : "light"}.svg`;
    writeFileSync(file, svgDocument(image.viewBox, image.title, image.draw(colors)));
  }
}
writeFileSync(readmeFile, readme());
console.log(`Wrote ${images.length * 2} images to assets/ and README.md.`);
