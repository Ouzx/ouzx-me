/**
 * Draws the brand originals from the skin (packages/ui tokens and fonts) into `design/incoming/`:
 * the favicon and app icon (the station mark's four letters stacked on the papered wall), the
 * link-preview images (the television on the wall, showing the station ident), the blank cards a
 * post's and a project's link preview is lettered on (a cassette's J-card for each kind of post,
 * a VHS sleeve for each colourway; `apps/api/src/modules/preview/preview.card.ts` writes on them)
 * and the email header (the mark on the masthead). `pnpm --filter @orkide/web media` then turns them into the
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
const { dark, light } = tokens.color;
/** A time of day's palette: afternoon (`light`, the default) or evening (`dark`). */
type Palette = Record<keyof typeof light, string>;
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

const page = (
  width: number,
  height: number,
  body: string,
  c: Palette = light
) => `<!doctype html>
<html><head><meta charset="utf-8"><link rel="stylesheet" href="${fonts}"><style>
  * { box-sizing: border-box; margin: 0; }
  body { position: relative; width: ${width}px; height: ${height}px; overflow: hidden; color: ${c.chalk}; font-family: Newsreader, serif;
    background: repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.07) 0 46px, rgba(255, 255, 255, 0.03) 46px 50px, transparent 50px 96px), linear-gradient(180deg, ${c.wall}, ${c["wall-deep"]}); }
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

/**
 * A cassette (`shared/set/Cassette.astro`, 200 × 128 units) in a kind's shell and stripe, its label
 * left blank: the card writes the title on the J-card beside it.
 */
const cassette = (
  shell: string,
  shellDark: string,
  stripe: string,
  width: number
) => {
  const reels = [
    [70, 28],
    [130, 19],
  ]
    .map(
      ([cx, pack]) => `<g transform="translate(${cx} 58)">
      <circle r="${pack}" fill="${paint.tape}"/>
      <circle r="13" fill="${paint.reel}"/>
      ${[0, 60, 120, 180, 240, 300].map((angle) => `<rect x="-1.8" y="-12.5" width="3.6" height="5.5" fill="${paint.ink}" transform="rotate(${angle})"/>`).join("")}
      <circle r="6.5" fill="${paint.ink}"/>
    </g>`
    )
    .join("");
  const screws = [
    [7, 7],
    [193, 7],
    [7, 121],
    [193, 121],
    [100, 103],
  ]
    .map(
      ([cx, cy]) =>
        `<circle cx="${cx}" cy="${cy}" r="2.6" fill="${paint.screw}"/>`
    )
    .join("");
  return `<svg viewBox="0 0 200 128" width="${width}">
    <defs><clipPath id="window"><rect x="44" y="36" width="112" height="44" rx="6"/></clipPath></defs>
    <rect width="200" height="128" rx="9" fill="${shell}"/>
    <rect x="10" y="9" width="180" height="84" rx="5" fill="${paint.label}"/>
    <rect x="10" y="72" width="180" height="21" fill="${stripe}"/>
    <text x="20" y="27" fill="${paint.ink}" font-family="Jost" font-weight="800" font-size="15">A</text>
    <g transform="translate(160 45) scale(.13)" fill="none" stroke="${paint.ink}" stroke-width="9">${LETTERS.join("")}</g>
    <text x="172.6" y="59" fill="${paint["ink-2"]}" font-family="Michroma" font-size="3.2" text-anchor="middle" letter-spacing=".2">MAGNETIC</text>
    <rect x="44" y="36" width="112" height="44" rx="6" fill="${paint.window}"/>
    <g clip-path="url(#window)">${reels}</g>
    <rect x="44" y="36" width="112" height="44" rx="6" fill="none" stroke="${paint.ink}" stroke-width="1.5"/>
    <path d="M38 128l10-26h104l10 26z" fill="${shellDark}"/>
    <circle cx="68" cy="116" r="4.5" fill="${paint.ink}"/><circle cx="132" cy="116" r="4.5" fill="${paint.ink}"/>
    <rect x="92" y="110" width="16" height="10" rx="2" fill="${paint.ink}"/>
    ${screws}
  </svg>`;
};

/** The cassette shells' paint, face and shadow side, and the label stripes' paint. */
const SHELLS = {
  amber: [paint["shell-amber"], paint["shell-amber-2"]],
  smoke: [paint["shell-smoke"], paint["shell-smoke-2"]],
  teal: [paint["shell-teal"], paint["shell-teal-2"]],
  white: [paint["shell-white"], paint["shell-white-2"]],
} as const;

const STRIPES = {
  leaf: paint.leaf,
  mustard: paint.mustard,
  orange: paint.orange,
  tomato: paint.tomato,
} as const;

/** Each kind of post's tape (`apps/web/src/shared/set/cassette-look.ts#KINDS`); no kind: white with red. */
const KIND_TAPES = {
  "": ["white", "tomato"],
  discoveries: ["white", "orange"],
  experiments: ["teal", "mustard"],
  learnings: ["smoke", "tomato"],
  "project-notes": ["amber", "leaf"],
} as const;

/**
 * A post's blank card: the cassette's J-card on the study's oxblood paper, its band in the kind's
 * stripe with the maker's mark, the ruled lines the title is written on, and the cassette beside
 * it. The card leaves the title, the kind and the running time to the API (`preview.card.ts`:
 * the J-card is 64, 64, 700 × 448).
 */
const jcard = (
  shellName: keyof typeof SHELLS,
  stripeName: keyof typeof STRIPES
) => {
  const [shell, shellDark] = SHELLS[shellName];
  const stripe = STRIPES[stripeName];
  const bandInk = stripeName === "mustard" ? paint["label-ink"] : paint.label;
  // The title's three ruled lines, then the rule over the facts.
  const rules = [0, 1, 2]
    .map(
      (line) =>
        `<div style="position:absolute; left:40px; right:40px; top:${172 + line * 72}px; height:2px; background:${paint["label-ink"]}26"></div>`
    )
    .join("");
  return page(
    1200,
    630,
    `<div style="position:absolute; inset:0; background: repeating-linear-gradient(90deg, ${paint.study} 0 30px, ${paint["study-2"]} 30px 33px, ${paint.study} 33px 37px, ${paint["study-2"]} 37px 40px, ${paint.study} 40px 76px)"></div>
    <div style="position:absolute; inset:0; background: linear-gradient(200deg, ${paint.sunlight}, transparent 60%); mix-blend-mode: screen; opacity: .55"></div>
    <div style="position:absolute; left:64px; top:64px; width:700px; height:448px; border-radius:6px; background:${paint.paper}; box-shadow: 0 30px 40px -18px rgba(0,0,0,.6), 0 2px 0 rgba(0,0,0,.25)">
      <div style="position:absolute; inset:0 0 auto; height:92px; border-radius:6px 6px 0 0; background:${stripe}; display:flex; align-items:center; justify-content:space-between; padding:0 32px">
        <span style="display:flex; align-items:center; gap:16px">${mark(bandInk, 132)}<span class="label" style="font-size:15px; color:${bandInk}">Magnetic</span></span>
        <span class="label" style="font-size:22px; color:${bandInk}">C-60</span>
      </div>
      ${rules}
      <div style="position:absolute; left:40px; right:40px; top:356px; height:2px; background:${paint["label-ink"]}"></div>
    </div>
    <div style="position:absolute; left:792px; top:214px; filter: drop-shadow(0 24px 22px rgba(0,0,0,.55))">${cassette(shell, shellDark, stripe, 360)}</div>
    <p class="label" style="position:absolute; right:56px; bottom:44px; font-size:18px; letter-spacing:0.12em; text-transform:none; color:${light["gold-ink"]}">ouzx.me</p>`
  );
};

/**
 * A project's blank card: its VHS sleeve in one of the shelf's four colourways (`Tape.astro`) on
 * the den's avocado paper, the maker's line across its top and the paper band its logo prints on,
 * empty; the API writes the logo, the title and the facts (`preview.card.ts`: the sleeve is
 * 96, 48, 300 × 536, its band 120, 140, 252 × 196).
 */
const sleeve = (colourway: 1 | 2 | 3 | 4) => {
  const box = paint[`sleeve-${colourway}`];
  const ink = paint[`sleeve-${colourway}-ink`];
  const light2 = paint[`sleeve-${colourway}-light`];
  return page(
    1200,
    630,
    `<div style="position:absolute; inset:0; background: radial-gradient(circle at 50% 50%, transparent 0 22px, ${paint["den-2"]} 22px 25px, transparent 25px) 0 0 / 96px 96px, ${paint.den}"></div>
    <div style="position:absolute; inset:0; background: linear-gradient(160deg, ${paint.sunlight}, transparent 55%); mix-blend-mode: screen; opacity: .45"></div>
    <div style="position:absolute; left:96px; top:48px; width:300px; height:536px; border-radius:8px; overflow:hidden; background:${box}; box-shadow: 0 30px 44px -18px rgba(0,0,0,.6)">
      <div style="display:flex; align-items:center; justify-content:space-between; padding:30px 24px 0; color:${ink}">
        ${mark(ink, 96)}<span class="label" style="font-size:13px">Magnetic</span>
      </div>
      <div style="position:absolute; left:24px; top:92px; width:252px; height:196px; border-radius:3px; background:${light2}"></div>
      <div style="position:absolute; inset:0; background: linear-gradient(100deg, rgba(255,255,255,.18), transparent 30% 80%, rgba(0,0,0,.2))"></div>
    </div>
    <p class="label" style="position:absolute; left:456px; top:86px; font-size:18px; color:${light["gold-ink"]}">ouzx.me · Projects</p>`
  );
};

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

/** The README's banner: the mark, the owner and the hero's line on the papered wall, the television beside them. */
const banner = (c: Palette) =>
  page(
    2560,
    640,
    `<div style="position:absolute; left:150px; top:46%; transform:translateY(-50%)">
      <p class="label" style="font-size:24px; color:${c["gold-ink"]}">Oğuzhan Kandakoğlu · Software engineer</p>
      <div style="display:flex; align-items:baseline; gap:18px; margin-top:44px">${mark(c.chalk, 520)}<span class="label" style="font-size:66px; letter-spacing:0.04em; text-transform:none; color:${c["gold-ink"]}; transform:translateY(-30px)">.me</span></div>
      <p style="font-size:48px; margin-top:40px; color:${c["chalk-2"]}">I build software, for work and for fun.</p>
    </div>
    <div style="position:absolute; left:0; right:0; bottom:0; height:72px; border-top:10px solid ${paint.wood}; background:${paint["wood-2"]}; box-shadow: inset 0 0 0 999px ${c === dark ? "rgba(0, 0, 0, 0.5)" : "transparent"}"></div>
    <div style="position:absolute; right:170px; top:128px; transform:scale(1.12); transform-origin:top right; filter: drop-shadow(0 26px 30px rgba(0, 0, 0, 0.45))">${television}</div>`,
    c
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
  preview("", "Oğuzhan Kandakoğlu", "Software engineer"),
  1200,
  630
);
await shoot(
  "og-blog.png",
  preview("Oğuzhan Kandakoğlu", "Blog", "What I learn and try"),
  1200,
  630
);
await shoot(
  "og-portfolio.png",
  preview("Oğuzhan Kandakoğlu", "Portfolio", "Selected projects"),
  1200,
  630
);
await Promise.all([
  ...Object.entries(KIND_TAPES).map(([kind, [shell, stripe]]) =>
    shoot(
      kind ? `og-jcard-${kind}.png` : "og-jcard.png",
      jcard(shell, stripe),
      1200,
      630
    )
  ),
  ...([1, 2, 3, 4] as const).map((colourway) =>
    shoot(`og-sleeve-${colourway}.png`, sleeve(colourway), 1200, 630)
  ),
]);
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
await mkdir(path.join(incoming, "readme"), { recursive: true });
await shoot("readme/banner-light.png", banner(light), 2560, 640);
await shoot("readme/banner-dark.png", banner(dark), 2560, 640);
await browser.close();
process.stdout.write(
  "brand: favicon, app icon, link previews, card bases, email header and README banner drawn\n"
);
