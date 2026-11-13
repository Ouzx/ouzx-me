/**
 * Draws the brand originals from the skin (packages/ui tokens and fonts) into `design/incoming/`:
 * the favicon and app icon (the station mark's four letters stacked on the papered wall), the
 * link-preview images (the television on the wall, showing the station ident) and the email
 * header (the mark on the masthead). `pnpm --filter @orkide/web media` then turns them into the
 * served files. A product with its own skin edits the markup below, or drops its own originals
 * into `design/incoming/` instead.
 *
 * Run: `pnpm --filter @orkide/web brand` (renders with Playwright's Chromium; fonts come from
 * Google Fonts, so it needs the network).
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { tokens } from "@orkide/ui/tokens/tokens";
import { chromium } from "@playwright/test";

const incoming = path.resolve(import.meta.dirname, "../../../design/incoming");
const { light } = tokens.color;
const { paint, picture } = tokens;

/** The station mark's strokes (`shared/set/Logo.astro`), 196 × 62 units. */
const LETTERS = [
  `<circle cx="27" cy="33" r="18"/>`,
  `<path d="M58 10.5V33a18 18 0 0 0 36 0V10.5"/>`,
  `<path d="M106 15h34l-34 36h34"/>`,
  `<path d="M152 15l36 36M188 15l-36 36"/>`,
];

/**
 * "ou" over "zx": the mark folded into a square for icons (100 × 100 units around 53.5, 60.5, the
 * letters spaced for the heavier stroke), chalk on the wall's teal.
 */
const icon = (size: number, radius: number) => {
  const scale = 0.42;
  const [o, u, z, x] = LETTERS;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}">
  <rect width="64" height="64" rx="${radius}" fill="${light.wall}"/>
  <g transform="translate(${32 - 53.5 * scale} ${32 - 60.5 * scale}) scale(${scale})" fill="none" stroke="${light.chalk}" stroke-width="11" stroke-linejoin="miter">
    ${o}<g transform="translate(4 0)">${u}</g><g transform="translate(-97 54)">${z}</g><g transform="translate(-93 54)">${x}</g>
  </g>
</svg>
`;
};

const fonts =
  "https://fonts.googleapis.com/css2?family=Jost:wght@800&family=Michroma&family=Newsreader:wght@400&display=block";

const page = (width: number, height: number, body: string) => `<!doctype html>
<html><head><meta charset="utf-8"><link rel="stylesheet" href="${fonts}"><style>
  * { box-sizing: border-box; margin: 0; }
  body { position: relative; width: ${width}px; height: ${height}px; overflow: hidden; color: ${light.chalk}; font-family: Newsreader, serif;
    background: repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.07) 0 46px, rgba(255, 255, 255, 0.03) 46px 50px, transparent 50px 96px), linear-gradient(180deg, ${light.wall}, ${light["wall-deep"]}); }
  .label { font-family: Michroma, sans-serif; letter-spacing: 0.16em; text-transform: uppercase; }
  .title { font-family: Jost, sans-serif; font-weight: 800; letter-spacing: -0.03em; line-height: 0.95; }
</style></head><body>${body}</body></html>`;

/** The mark in `colour`, `width` px wide. */
const mark = (colour: string, width: number) =>
  `<svg viewBox="0 0 196 62" width="${width}"><g fill="none" stroke="${colour}" stroke-width="9" stroke-linejoin="miter">${LETTERS.join("")}</g></svg>`;

/** The television (620 × 432, as `TvBody.astro`) showing the ident's last frame. */
const television = `<svg viewBox="0 0 620 432" width="600">
  <defs>
    <clipPath id="tube"><rect x="36" y="44" width="460" height="345" rx="40"/></clipPath>
    <filter id="glow" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="7" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="620" height="432" rx="44" fill="${paint.wood}"/>
  <path d="M0 380v8a44 44 0 0 0 44 44h532a44 44 0 0 0 44-44v-8z" fill="${paint["wood-2"]}" opacity=".55"/>
  <rect x="16" y="16" width="588" height="400" rx="32" fill="${paint.char}"/>
  <rect x="25" y="31" width="482" height="370" rx="43" fill="${paint.ink}" stroke="${paint.chrome}" stroke-width="3"/>
  <g clip-path="url(#tube)">
    <svg x="36" y="44" width="460" height="345" viewBox="0 0 640 480">
      <rect width="640" height="480" fill="${picture.black}"/>
      <g filter="url(#glow)">
        <g transform="translate(88 148) scale(2)" fill="none" stroke="${picture.phosphor}" stroke-width="9">${LETTERS.join("")}</g>
        <text x="490" y="258" fill="${picture.phosphor}" font-family="Michroma" font-size="30">.me</text>
        <rect x="160" y="300" width="320" height="2" fill="${picture.phosphor}"/>
      </g>
    </svg>
  </g>
  <g transform="translate(554 0)">
    <g transform="translate(-21 52) scale(.215)" fill="none" stroke="${paint.chrome}" stroke-width="10">${LETTERS.join("")}</g>
    <circle cy="127" r="25" fill="${paint.ink}"/><circle cy="127" r="21" fill="${paint["wood-2"]}"/><circle cy="127" r="17" fill="${paint.chrome}"/>
    <circle cy="212" r="18" fill="${paint.ink}"/><circle cy="212" r="15" fill="${paint["wood-2"]}"/><circle cy="212" r="11" fill="${paint.chrome}"/>
    ${Array.from({ length: 11 }, (_, index) => `<rect x="-30" y="${252 + index * 12}" width="60" height="4.5" rx="2.2" fill="${paint.ink}"/>`).join("")}
  </g>
</svg>`;

/** The link preview: the television on the papered wall, and what the page is beside it. */
const preview = (eyebrow: string, title: string, sub: string) =>
  page(
    1200,
    630,
    `<div style="position:absolute; left:56px; top:106px; filter: drop-shadow(0 26px 30px rgba(0, 0, 0, 0.45))">${television}</div>
    <div style="position:absolute; left:716px; right:56px; top:0; bottom:0; display:flex; flex-direction:column; justify-content:center; gap:22px">
      ${eyebrow ? `<p class="label" style="font-size:17px; color:${light["gold-ink"]}">${eyebrow}</p>` : ""}
      <p class="title" style="font-size:74px">${title}</p>
      <p style="font-size:30px; line-height:1.3; color:${light["chalk-2"]}">${sub}</p>
    </div>`
  );

const browser = await chromium.launch();
const shoot = async (
  file: string,
  html: string,
  width: number,
  height: number,
  transparent = false
) => {
  const tab = await browser.newPage({ viewport: { height, width } });
  await tab.setContent(html, { waitUntil: "networkidle" });
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({
    omitBackground: transparent,
    path: path.join(incoming, file),
  });
  await tab.close();
};

await mkdir(incoming, { recursive: true });
await writeFile(path.join(incoming, "favicon.svg"), icon(64, 14));
await shoot(
  "favicon.png",
  `<style>body { margin: 0; background: transparent; }</style>${icon(1024, 14)}`,
  1024,
  1024,
  true
);
await shoot(
  "app-icon.png",
  `<style>body { margin: 0; }</style>${icon(1024, 0)}`,
  1024,
  1024
);
await shoot(
  "og-default.png",
  preview("", "Oğuzhan Kandakoğlu", "Full-stack developer · Bielefeld"),
  1200,
  630
);
await shoot(
  "og-blog.png",
  preview("Oğuzhan Kandakoğlu", "Blog", "Notes from my projects"),
  1200,
  630
);
await shoot(
  "og-portfolio.png",
  preview("Oğuzhan Kandakoğlu", "Portfolio", "Selected projects"),
  1200,
  630
);
await shoot(
  "email-header.png",
  page(
    1200,
    300,
    `<div style="position:absolute; inset:0; display:flex; align-items:center; justify-content:space-between; padding:0 72px; background:${light["wall-deep"]}cc">
      <div style="display:flex; align-items:baseline; gap:10px">${mark(light.chalk, 300)}<span class="label" style="font-size:40px; letter-spacing:0.04em; text-transform:none; color:${light["gold-ink"]}">.me</span></div>
      <p class="label" style="font-size:24px; color:${light["chalk-2"]}">Oğuzhan Kandakoğlu</p>
    </div>`
  ),
  1200,
  300
);
await browser.close();
process.stdout.write(
  "brand: favicon, app icon, link previews and email header drawn\n"
);
