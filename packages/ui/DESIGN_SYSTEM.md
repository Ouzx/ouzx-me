# ouzx.me design system · The living room

```tree
ouzx.me design system: the living room, a skin of tokens, six fonts, the drawings' paint, the kit classes and the television, which a product replaces without touching page structure ← see [[docs/flows/skin]]
├── Files
│   ├── Tokens → the source of truth: the afternoon (light), the evening (dark), and `paint` and `picture` the same in both → packages/ui/src/tokens/tokens.json
│   ├── The build → `pnpm --filter @orkide/ui tokens` writes the generated files and this document's contrast table → packages/ui/scripts/tokens.ts
│   ├── Generated → never edited by hand: the custom properties and Tailwind's theme, and the same values typed for scripts → packages/ui/src/styles/tokens.css, packages/ui/src/tokens/tokens.ts
│   ├── The kit classes → the `o-*` component classes and the surfaces, shared by Astro markup and the React kit → packages/ui/src/styles/kit.css
│   ├── The paint → the drawings' `c-*` fills, `s-*` strokes and `t-*` lettering → packages/ui/src/styles/paint.css
│   ├── Keyframes → and the page-change transition → packages/ui/src/styles/motion.css
│   ├── Effects → `meters`, the admin's VU columns and the reading dial → packages/ui/src/effects/meters.ts#meters
│   ├── The React kit → `@orkide/ui/kit/<name>`: shadcn's APIs on Base UI behaviour and the kit classes → packages/ui/package.json
│   ├── Globals → imports the above, maps shadcn's names onto the skin, the prose of documents → packages/ui/src/styles/globals.css
│   ├── Components → every component and every piece of the set ← see [[packages/ui/components]]
│   └── The web app's pieces → the drawings in `apps/web/src/shared/set`, the television, the room → apps/web/src/shared/tv/tv.ts, apps/web/src/modules/home/Room.astro
├── Surfaces → two that share every class: a surface class remaps the semantic tokens → packages/ui/src/styles/kit.css
│   ├── Paper → the admin, documents, forms on paper
│   ├── The set → `o-set`, the public `<body>`
│   ├── Teak → `o-wood`, teak furniture
│   ├── The darkened room → `o-cinema`, project pages and the off-air pages
│   └── A sheet → `o-paper o-sheet`, a project's or a post's text on the set
├── Using it → tokens as Tailwind utilities and as custom properties → packages/ui/src/styles/tokens.css
│   ├── Do → every value from a token, drawings coloured by classes, one `signal` per view, a designed resting state first
│   └── Don't → `gold` as small text on the afternoon wall, a second accent, the television where no set is shown, `style` attributes or `define:vars`
├── Type → six families, one per role: Jost, Newsreader, Michroma, VT323, Courier Prime and Caveat Brush
│   └── Font loading → the Astro Fonts API from Google, `latin` and `latin-ext`; Jost and Newsreader preloaded → apps/web/astro.config.ts
│         a script reads a hashed family from its CSS variable before drawing (apps/web/src/shared/tv/tv.ts#font)
├── Light → afternoon (light, the default) or evening (dark), picked by the footer's day/night switch → apps/web/src/shared/theme/ThemeSwitch.astro
│   ├── The room after dark → `.dark` sets `--shade-on: 1`: the evening shade, the lamp and the night fade in → apps/web/src/modules/home/room/room.css
│   └── The television's light → `--tv-glow`, `--tv-tint` and `--tv-amount`, set by its script → apps/web/src/modules/home/room/room-tv.ts#switchOn
├── Motion
│   ├── Load → the room still at first paint, then the television warms up and plays its programmes → apps/web/src/shared/motion/motion.ts#afterFirstPaint
│   ├── Ambient → CSS life stopped by the global rules; now and then one thing in view stirs by itself → apps/web/src/shared/set/poke.ts
│   ├── The pointer → one small physics, a damped spring each, with a fine pointer and motion allowed → apps/web/src/shared/set/near.ts
│   ├── Switches → every lamp switches when clicked, and its light follows it → apps/web/src/shared/set/light.css
│   ├── Doors → a mask over the room behind it: the room held still by `sticky`, the door opened on a CSS view timeline; nothing is hijacked → apps/web/src/modules/home/rooms/door.css
│   ├── Press → a key drops 1 px on hover and 2 px on press → packages/ui/src/styles/kit.css
│   ├── Page changes → View Transitions that walk through the house, pages changed in place ← see [[docs/router]]
│   └── Reduced motion → the system setting and the footer's motion key give the resting state → apps/web/src/shared/motion/motion.ts#motionAllowed
├── Contrast → computed from the tokens by the build (WCAG 2.2), written between the `contrast` markers → packages/ui/scripts/tokens.ts
└── Replacing the skin → a product keeps Orkide's pages, components and APIs and changes how they look
    ├── 1. Tokens → both lights, paint, picture, type, radii, shadows and motion; keep the semantic names → packages/ui/src/tokens/tokens.json
    ├── 2. Fonts → the six families and the `<Font>` tags → apps/web/astro.config.ts, apps/web/src/shared/layouts/BaseLayout.astro, apps/web/src/modules/admin/AdminLayout.astro
    ├── 3. Drawings and motion → the set's pieces, the room and the keyframes; less motion is amplitudes at 0 → packages/ui/src/styles/motion.css
    └── 4. Brand assets → drawn from the tokens, the house photographed for the README, then served → apps/web/scripts/brand.ts, apps/web/scripts/capture.ts ← see [[docs/media-prompts]]
```

The site is a 1960s living-room set (ADR-036), grown into a house. The home page walks through it: the living room with a television that plays the station, the den with every project on tape, the study with every post on cassette (the tapes and cassettes are the house's own make, ouzx magnetic), the record room with the designs on vinyl. Every page ends outside the front door: the site's footer is the garden in front of the house. The look is a **skin**: tokens, six fonts, the drawings' paint, the kit classes and the television. A product built on Orkide replaces the skin without touching page structure (see [Replacing the skin](#replacing-the-skin)).

- **Prototype:** the living-room artifact, https://claude.ai/artifact/W3c8AQE3DK5WHXiPrFXTzW (November 2026). It is the visual and motion reference for every page: the room, the tape cabinet and the VCR, the cassette rack and deck, the label maker and the divider, the telephone and the off-air pages.
- **Techniques:** flat cut-paper drawings as server-rendered SVG coloured by classes; light as blend layers over them (a multiply shade for the evening, a screen layer for what glows); a WebGL picture tube.

## Files

| File | What it is |
| --- | --- |
| `src/tokens/tokens.json` | **Source of truth.** W3C Design Tokens; `$value` is the afternoon (light), `$extensions.dark` the evening (dark). `paint` and `picture` are the same in both lights. |
| `scripts/tokens.ts` | Builds the two files below and the contrast table in this document: `pnpm --filter @orkide/ui tokens`. |
| `src/styles/tokens.css` | Generated. Custom properties (`--o-*`) for `:root` and `.dark`, `--o-paint-*` and `--o-picture-*`, and the Tailwind `@theme` blocks. |
| `src/tokens/tokens.ts` | Generated. The same values, typed, for scripts: the television draws with `tokens.paint` and `tokens.picture`. |
| `src/styles/kit.css` | The component classes (`o-key`, `o-langsw`, `o-sleeve`, `o-cassette`, `o-tag`, `o-tube`, `o-unit`…), shared by Astro markup and the React kit, and the surfaces. |
| `src/styles/paint.css` | The drawings' paint: `c-*` fills, `s-*` strokes and `t-*` lettering for SVG. |
| `src/styles/motion.css` | Keyframes (`o-pulse`, `o-blink`, `o-spin`, `o-segment`, `o-channel-out`, `o-fade`) and the page-change transition. |
| `src/effects/` | Typed presets: `meters` (the admin's VU columns, the reading dial). |
| `src/kit/` | The React kit for islands and the admin: the shadcn APIs the admin used, on Base UI behaviour and the kit classes. |
| `src/styles/globals.css` | Imports the above; maps shadcn's names (`--background`, `--primary`…) onto the skin for the parked components; the prose of documents. |
| `components.md` | Every component and every piece of the set: anatomy, API, states and the empty states. |

Generated files are never edited by hand (workspace rule 12): change `tokens.json` and run the script. Pieces that belong to the web app live there: the drawings and the television in `apps/web/src/shared/set` and `shared/tv`, the room in `modules/home`.

## Surfaces

Two surfaces share every class. A surface class remaps the semantic tokens, so a component reads on either without variants.

| Surface | Class | Where | `case` / `ink` / `ink-2` / `line` / `focus` / accent text |
| --- | --- | --- | --- |
| Paper | none (`o-paper` inside the set) | the admin, documents, forms on paper | `case`, `ink`, `ink-2`, `line`, `focus`, `signal-ink` |
| The set | `o-set` (the public `<body>`) | public pages | `wall`, `chalk`, `chalk-2`, `chalk-line`, `gold`, `gold-ink` |
| Teak | `o-wood` | teak furniture (no page uses it since the shelf became the den) | as the set, on `wood` with its grain |
| The darkened room | `o-cinema` | project pages, off-air pages | as the set, on `cinema` |
| A sheet | `o-paper o-sheet` | a project's or a post's text on the set | paper, with an edge and a cast shadow; the raised paper in the evening |

## Using it

Tokens surface as Tailwind utilities and as custom properties.

| Kind | Utilities | Custom properties |
| --- | --- | --- |
| Colour | `bg-wall`, `bg-wall-deep`, `bg-wood`, `bg-cinema`, `text-chalk`, `text-chalk-2`, `text-gold-ink`, `bg-case`, `bg-panel`, `bg-deep`, `text-ink`, `text-ink-2`, `bg-signal`, `text-signal-ink`, `text-on-signal`, `bg-screen`, `text-led`, `border-line`… | `--o-wall`, `--o-ink`… |
| Paint, picture |  | `--o-paint-wood`, `--o-paint-brass`, `--o-paint-sleeve-1`… `--o-picture-phosphor`, `--o-picture-bar-red`… |
| Type | `font-display`, `font-text` (`font-sans` is the display face for the parked shadcn parts), `font-label`, `font-led`, `font-mono`, `font-hand`; `text-2xs` … `text-4xl`, `text-lead`, `text-heading`, `text-section`, `text-title`, `text-display`; `tracking-display`, `tracking-widest`… |  |
| Shape | `rounded-xs` … `rounded-3xl`, `rounded-device` |  |
| Depth | `shadow-raised`, `shadow-recess`, `shadow-unit`, `shadow-cast`, `shadow-bezel` | `--o-shadow-*` |
| Motion | `ease-spring`, `ease-out`, `ease-breathe`, `ease-blink` | `--o-dur-*`, `--o-stagger-*`, `--o-reduced-*` |
| Layout |  | `--o-container`, `--o-page`, `--o-measure`, `--o-header` (100 px on phones), `--o-bay`, `--o-gutter`, `--o-z-*` |

**Do**

- Take every colour, size, radius, shadow, easing and duration from a token. Component code has no hex values, px colours or easing strings (`grep` for `#[0-9a-f]{3,6}`, `rgba(` and `cubic-bezier(` outside `packages/ui/src/tokens` and `styles` must find nothing). Scripts that draw take `tokens.paint` and `tokens.picture`, with `rgba()` from `shared/tv/tv.ts` for alpha.
- Draw objects as SVG coloured by `c-*` classes, never `fill` attributes, so the light, not the drawing, decides the hour.
- Use `signal` (burnt orange) for one thing per view: the primary key, the on-air lamp. `gold` marks focus and lit lamps on the set; `gold-ink` is gold as text.
- Letter devices in `font-label` caps (`tracking-widest`), titles in `font-display`, reading in `font-text`, screens in `font-led`, labels on tapes in `font-hand`.
- Give every animated part a designed resting state first: its base style is what no-JS, reduced-motion and `html.calm` visitors see, and what axe checks. The global rules end every animation at once, so a keyframe never holds the resting look.
- Let `ease-spring` carry releases (keys, a tape pulled from the shelf) and `ease-out` carry arrivals (the light, a page coming in).

**Don't**

- Don't put `gold` as small text on the afternoon wall (3.4:1): use `gold-ink`. Don't put `danger` on the set: errors there read in `gold-ink`.
- Don't add a second accent. Lamps (`ok`, `warn`, `hot`, `danger`) are states; the room's own colours (orange chair, mustard curtains) are paint, not interface.
- Don't load the television where no set is shown, before first paint, or when `motionAllowed()` is false.
- Don't use `style` attributes or `define:vars` (the CSP is hashed, ADR-015); scripts may set `element.style`.

## Type

| Role | Family | Loaded | Used for |
| --- | --- | --- | --- |
| `display` | Jost | `wght` 500–800, normal | Titles, headings, the television's lettering, the admin's text |
| `text` | Newsreader | `wght` 400–700, normal and italic | Running text, ledes, documents |
| `label` | Michroma | 400 | Device lettering: keys, switches, eyebrows, labels, tags of meta |
| `led` | VT323 | 400 | Readouts: the VCR's clock, the admin's screens, the on-screen display |
| `mono` | Courier Prime | 400 | Code, index cards, the typescript on a J-card |
| `hand` | Caveat Brush | 400 | Felt-tip on tape and cassette labels |

Headings take `text-wrap: balance`, paragraphs `text-wrap: pretty`. Running text stays near 65 characters (`--o-measure`). Michroma is wide: keys wrap rather than widen a form, and long Turkish labels wrap inside their own box, never the page. Every family carries `latin-ext`, so ş, ğ, ı and İ come from the font itself.

**Font loading.** Fonts go through the Astro Fonts API (`apps/web/astro.config.ts`) from the Google provider, `latin` and `latin-ext`, with only the weights and styles above. Each family is a CSS variable (`--font-jost`, `--font-newsreader`, `--font-michroma`, `--font-vt323`, `--font-courier`, `--font-caveat`) that the `font.family` tokens wrap in fallbacks. Jost and Newsreader are preloaded; the others swap in. The API hashes family names: a script reads the family from the CSS variable (`font` in `shared/tv/tv.ts` does) before drawing.

## Light

The two lights are the two themes, and the day/night switch in the footer picks them (`ThemeSwitch.astro`): afternoon (day) is light and the default, evening (night) dark; the visitor's choice is stored in the browser. On the home page the same switch lights the room: `.dark` sets `--shade-on: 1`, which fades in the evening shade (a multiply layer in `paint-dusk` with the lamp's pool and the screen's light cut out of it), the lamp's bulb and pool, and the night outside the window, over `--o-dur-light` (1.2 s). The television's picture tints the room through `--tv-glow`, `--tv-tint` and `--tv-amount`, set by its script; at rest they hold a phosphor default.

## Motion

- **Load:** the room is still at first paint. After first contentful paint, when motion is allowed, the television warms up (the picture opens from a line) and plays the programme on its slider (the ident and the name, a preview per tape, the cassettes' J-card), moving on by itself round and round; when the visitor drives it, it leaves the controls to them for a while, then carries on.
- **Ambient:** clouds drift past the window, steam rises from the coffee, the pothos sways, the cat breathes and sways its tail, pendant lamps sway a little on their cords, dust turns in the light, stars and the town's windows blink in the evening. All CSS, all stopped by the global rules. Now and then one thing in view stirs by itself, as if poked (`poke.ts`, `data-idle`): the roof cat tilts its head, the kitten in its portrait blinks, a chick peeks out of the birdhouse, a book slides out; one at a time, seconds apart, on screen only.
- **The pointer:** with a fine pointer and motion allowed, things the pointer brushes move by one small physics (`near.ts`): a damped spring each, driven by the pointer's speed where it touches, from any side. Hanging lamps, chains and a pencil swing as pendulums both ways, plants and fabric lean away and spring back with a little overshoot, reels and the globe spin and slow, an aerial wobbles, the cats' tails and eyes follow it; the telephone rings, a mouse comes out to look. Touch and keyboards poke the same things.
- **Switches:** every lamp in the house switches when clicked (`aria-pressed`), and the light it casts follows it: quick (`--o-dur-lamp`), as a lamp is. That light reads as light (`apps/web/src/shared/set/light.css`): a glow around the lit shade, a soft cone out of it and a pool where it lands, strong after dark; by day the glow and the pool show, the beam hardly.
- **Doors:** each door between the rooms is a mask the visitor scrolls through: the door and the room behind it both stay on screen while a CSS view timeline brings the leaving room's wall closer and swings the door open onto the room, which never moves (it is held by `position: sticky`, never by an animation), and we pass through until the casing has left the screen; the room then stays a little longer, all there, before the page scrolls on through it. The page keeps its own scroll; nothing is hijacked. At rest (no support, reduced motion, `html.calm`) a door is a short band standing open, part of the house.
- **Press:** a key drops 1 px on hover and 2 px on press (the primary key 4 px, losing its side); a tape leans and its cassette rises out of the sleeve; a cassette's reels turn under the pointer.
- **Page changes:** View Transitions that walk through the house (`components.md` · Page transitions): into a room through its door, back to the house out of it, the tape or the cassette flying between its room and the player; from one tape or post to the next the player stays put, ejects what it plays and takes the next while the sheet is changed; anything else turns the channel. The radio keeps playing: pages change in place.
- **Reduced motion:** the system setting and the motion key in the footer (`html.calm`, `motionAllowed()`) give the resting state. The television never loads and its tube shows the still frame; nothing drifts or sways; keys, tapes and cassettes answer hover and press with colour (`--o-reduced-feedback`); pages change without a transition. Switching the set off stops the motion; switching it on brings everything back without a reload.

## Contrast

Ratios are computed by `scripts/tokens.ts` from the tokens (WCAG 2.2; translucent colours composited over their background). ⚠️ marks a pair below its minimum.

<!-- contrast:start -->
| Pair | Used for | Needs | Light | Dark |
| --- | --- | --- | --- | --- |
| `chalk` on `wall` | Text on the set (public pages) | 4.5:1 | 5.81 | 13.57 |
| `chalk-2` on `wall` | Secondary text and meta lines on the set | 4.5:1 | 4.88 | 9.83 |
| `gold-ink` on `wall` | Eyebrows and cues on the set | 4.5:1 | 4.58 | 9.59 |
| `chalk` on `wall-deep` | The masthead | 4.5:1 | 7.97 | 15.02 |
| `chalk-2` on `wall-deep` | Secondary text in the masthead | 4.5:1 | 6.69 | 10.88 |
| `gold-ink` on `wall-deep` | Eyebrows on the deep wall | 4.5:1 | 6.29 | 10.61 |
| `chalk` on `wood` | Text on the tape shelf | 4.5:1 | 7.19 | 12.08 |
| `chalk-2` on `wood` | Captions on the tape shelf | 4.5:1 | 6.03 | 8.76 |
| `gold-ink` on `wood` | Eyebrows on the tape shelf | 4.5:1 | 5.67 | 8.54 |
| `chalk` on `cinema` | Text in the darkened room (footer, project pages) | 4.5:1 | 13.83 | 16.13 |
| `chalk-2` on `cinema` | Secondary text in the darkened room | 4.5:1 | 11.60 | 11.69 |
| `gold` on `wall` | Focus ring and lamps on the set (non-text, 3:1) | 3:1 | 3.42 | 9.59 |
| `gold` on `wood` | Focus ring on the tape shelf (non-text, 3:1) | 3:1 | 4.24 | 8.54 |
| `ink` on `case` | Text on paper (documents, forms, the admin) | 4.5:1 | 14.19 | 14.07 |
| `ink` on `panel` | Text on raised paper | 4.5:1 | 12.52 | 12.86 |
| `ink` on `deep` | Text in field wells | 4.5:1 | 11.07 | 14.80 |
| `ink-2` on `case` | Secondary text and labels on paper | 4.5:1 | 6.37 | 7.81 |
| `ink-2` on `panel` | Labels on raised paper | 4.5:1 | 5.62 | 7.14 |
| `placeholder` on `deep` | Placeholders in field wells | 4.5:1 | 4.97 | 8.22 |
| `signal-ink` on `case` | The accent as text on paper | 4.5:1 | 5.61 | 7.75 |
| `signal-ink` on `panel` | Accent text on raised paper | 4.5:1 | 4.95 | 7.09 |
| `danger` on `case` | Error messages | 4.5:1 | 6.15 | 7.02 |
| `danger` on `panel` | Error text on raised paper (never inside a well) | 4.5:1 | 5.43 | 6.42 |
| `on-signal` on `signal` | Primary keys | 4.5:1 | 5.00 | 6.69 |
| `on-signal` on `signal-hi` | Top of a primary key | 4.5:1 | 4.61 | 7.79 |
| `led` on `screen` | Readouts on glass (VFD, the admin's screens) | 4.5:1 | 14.71 | 15.69 |
| `focus` on `case` | Focus ring on paper (non-text, 3:1) | 3:1 | 5.61 | 10.43 |
| `focus` on `panel` | Focus ring on raised paper (non-text, 3:1) | 3:1 | 4.95 | 9.54 |
| `ink` on `case` | Rules and key outlines on paper (non-text, 3:1) | 3:1 | 14.19 | 14.07 |
| `series-1` on `case` | A chart's marks on paper (non-text, 3:1) | 3:1 | 5.18 | 5.02 |
| `series-2` on `case` | A chart's marks on paper (non-text, 3:1) | 3:1 | 6.85 | 9.66 |
| `series-3` on `case` | A chart's marks on paper (non-text, 3:1) | 3:1 | 3.07 | 11.53 |
| `series-4` on `case` | A chart's marks on paper (non-text, 3:1) | 3:1 | 4.16 | 7.85 |
<!-- contrast:end -->

## Replacing the skin

A product keeps Orkide's pages, components and APIs and changes how they look:

1. **Tokens.** Edit `packages/ui/src/tokens/tokens.json` (colours for both lights, paint, picture, type scale, radii, shadows, motion) and run `pnpm --filter @orkide/ui tokens`. Keep the semantic token names: components use them. Check the contrast table this writes above.
2. **Fonts.** Replace the six families in `apps/web/astro.config.ts` and the `<Font>` tags in `BaseLayout` and `AdminLayout`. Either keep the CSS variable names or point the `font.family` tokens at the new ones.
3. **Drawings and motion.** The set's pieces are components in `apps/web/src/shared/set` and the room in `modules/home`; keyframes are in `src/styles/motion.css`. A product that wants less motion sets amplitudes to 0 rather than deleting code paths.
4. **Brand assets.** `pnpm --filter @orkide/web brand` (`apps/web/scripts/brand.ts`) draws the favicon, app icon, link previews, email header and README banner from the tokens (the station mark folded into a square on the wall's teal; the television on the papered wall), `pnpm --filter @orkide/web capture` (`apps/web/scripts/capture.ts`) photographs the house for the README, and `pnpm --filter @orkide/web media` serves them (`add-media-asset` skill). Redraw them in the script's markup, or drop new originals into `design/incoming/`.

What a product does **not** change for a reskin: page structure under `apps/web/src/pages`, component props, the `@orkide/*` package names, translated strings (Paraglide) or site content (`loadSite`).
