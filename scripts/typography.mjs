/*
  Typography: sets text in Roboto Flex for the dashboard's SVGs. Widths come from the font file
  itself, so pills and wrapped lines fit exactly. The same file is embedded in every SVG through
  fontCss, because an SVG shown as an image cannot load a font from anywhere else.

  Usage:
    measure("Courier", 19, 680)
    wrap(description, 14, 420, 348, 2)
    text(24, 40, "Languages", { size: 16, weight: 650, fill: "#1b1b21" })
*/

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as fontkit from "fontkit";

const fontFile = fileURLToPath(
  new URL("../node_modules/@fontsource-variable/roboto-flex/files/roboto-flex-latin-wght-normal.woff2", import.meta.url),
);

const font = fontkit.openSync(fontFile);
const fontAtWeight = new Map();

export const fontCss = `@font-face { font-family: "Roboto Flex"; src: url(data:font/woff2;base64,${readFileSync(fontFile).toString("base64")}) format("woff2"); font-weight: 100 1000; }
text { font-family: "Roboto Flex", "Google Sans", "Segoe UI", system-ui, sans-serif; }`;

export function escapeXml(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function measure(content, size, weight) {
  if (!fontAtWeight.has(weight)) {
    fontAtWeight.set(weight, font.getVariation({ wght: weight }));
  }
  const weighted = fontAtWeight.get(weight);
  return (weighted.layout(content).advanceWidth / weighted.unitsPerEm) * size;
}

export function wrap(content, size, weight, maxWidth, maxLines) {
  const lines = [];
  let line = "";
  for (const word of content.split(" ")) {
    const longer = line === "" ? word : `${line} ${word}`;
    if (line !== "" && measure(longer, size, weight) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  lines.push(line);

  if (lines.length > maxLines) {
    throw new Error(`"${content}" takes ${lines.length} lines at ${size}px and only ${maxLines} fit. Shorten it in profile.mjs.`);
  }
  return lines;
}

export function text(x, y, content, { size, weight, fill, anchor, tracking, opacity }) {
  const attributes = [`x="${x}"`, `y="${y}"`, `font-size="${size}"`, `font-weight="${weight}"`, `fill="${fill}"`];
  if (anchor) {
    attributes.push(`text-anchor="${anchor}"`);
  }
  if (tracking) {
    attributes.push(`letter-spacing="${tracking}em"`);
  }
  if (opacity !== undefined) {
    attributes.push(`fill-opacity="${opacity}"`);
  }
  return `<text ${attributes.join(" ")}>${escapeXml(content)}</text>`;
}
