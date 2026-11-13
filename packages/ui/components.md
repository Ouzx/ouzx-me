# Components · The living room

## Strategy

- **Behaviour from Base UI, looks from us.** `@base-ui/react` keeps providing the accessible behaviour that is hard to get right: focus traps, dialogs, menus, select, tooltips, toasts. Our components wrap its primitives and style them with the skin's tokens. Plain controls (links, buttons, fields, switches) are native elements.
- **Where they live.** The class contract is `src/styles/kit.css` (`o-*` classes) and `src/styles/paint.css` (the drawings' `c-*`, `s-*`, `t-*`). Public pages are Astro markup on those classes, so they render without hydration; the React kit in `src/kit/` (`@orkide/ui/kit/<name>`) wraps Base UI with the same classes for islands and the admin. The set's pieces are Astro components in `apps/web/src/shared/set`, the television in `apps/web/src/shared/tv`, the sound in `apps/web/src/shared/sound`.
- **shadcn is parked** in `src/shadcn/` (`@orkide/ui/shadcn/<name>`), untouched, with its tokens aliased onto the skin in `globals.css`. Whatever stays unused is ignored by Knip, not deleted.
- **Two surfaces, one contract.** Every class reads on paper and on the set (`DESIGN_SYSTEM.md` · Surfaces). A new piece takes `--o-ink`, `--o-line`, `--o-focus`, never a fixed chalk or ink, unless it is an object with its own paint (a tape is black on any wall).

## Shared states

| State | Treatment |
| --- | --- |
| Default | Keys: a 1.5 px ring in the current colour; the primary key orange with its side |
| Hover | Rises 1 px; a tape leans and lifts, a cassette's reels turn |
| Press | Drops 2 px (the primary key 4 px, losing its side) in `--o-dur-press`; springs back over `--o-dur-spring` |
| Focus-visible | 3 px ring in `--o-focus` (dark rust on paper, gold on the set), 3 px offset |
| Disabled | 45 % opacity, no movement, `cursor: not-allowed` |
| Loading | Label kept; a lamp turns `warn` and pulses (`o-pulse`); `aria-busy` |
| Success | Lamp turns `ok`; a chime when sound is on; label or screen says what happened |
| Error | Message under the part in `danger` (on the set: `gold-ink`), linked with `aria-describedby`; the part keeps its value |
| Reduced motion | Nothing moves; hover and press change colour only (`--o-reduced-feedback`) |

## Interface parts

| Part | Classes | Notes |
| --- | --- | --- |
| Key | `o-key`, `o-key-signal`, `o-key-ghost`, `o-key-danger`, `o-key-sm`, `o-key-lg`, `o-key-icon`; `o-link` | A piano key lettered in Michroma caps. Labels wrap (balanced) rather than widen a form. `[aria-pressed]`/`[aria-current]` light its `o-lamp`. React: `Button` (`default` is the signal key). |
| Toggle | `o-toggle` > `o-toggle-lamp`, an icon, `o-toggle-text` | The masthead's lamp (`ThemeSwitch.astro`, `aria-pressed`, pressed is the evening) and sound (`SoundSwitch.astro`, `role="switch"`). The text hides on phones; the name stays. |
| Language slide | `o-langsw` with links and `o-langsw-track` | `LocaleSwitch.astro`. Each language is a link to this page's alternate; the knob sits on the current side (`data-position`). |
| Switch | `o-switch` > `o-slot` > `o-thumb` | The admin's slide switches (Base UI `data-checked`). |
| Lamp | `o-lamp`, `data-tone="ok \| warn \| signal \| hot"`, `o-lamp-pulse`; `o-lampline` | A state, never decoration. |
| Power key | `o-power` > `o-lamp`, label | The set's off switch in the footer (`MotionSwitch.astro`): `aria-pressed` true is the set off, `html.calm` (ADR-029). Hidden when the system already reduces motion. |
| Eyebrow, section head, more | `o-eyebrow` (+ `o-badge` for a channel number), `o-shead` > `o-shead-title`, `o-shead-lede`; `o-more` | Michroma caps in the accent text colour; Jost titles; a "see all" with an arrow on a rule. |
| VFD | `o-vfd`, `o-mini` | Cyan readout on glass (`led` on `screen`). |
| Cabinet and screen | `o-device` (+ `o-screw-*`), `o-display`, `o-display-top`, `o-display-title`, `o-caret`, `o-readout` | A teak cabinet with a screen: the admin's sign-in, the error panels until the off-air pages arrive. |
| Panel, unit, meter | `o-panel`, `o-status`; `o-unit`, `o-unit-title`, `o-meter`, `o-lcd`, `o-vu`, `o-vu-col` | Raised paper; the admin's screens on glass. |
| Field | `o-field` > `o-label`, `o-well`, `o-error` | `aria-invalid` rings the well in `danger`. |
| Index card, entry | `o-spec`; `o-sec-head`, `o-sec-no`, `o-sec-title`, `o-entries`, `o-entry` | Listings until the cabinet and the rack arrive. |
| Admin bay, table, tabs, menus | `o-bay`, `o-bay-link`, `o-mode`; `o-table`; `o-tabs`, `o-tab`; `o-popup`, `o-popup-menu`, `o-item`, `o-backdrop`; `o-check`, `o-skeleton`, `o-avatar` | Paper and ink, Jost text. |
| Close-down | `o-closedown` (with `o-cinema`), `o-closedown-grid`, `o-closedown-text`, `o-closedown-title`, `o-closedown-links`, `o-small` | `SiteFooter.astro`. |

## The set's pieces

Every piece is a server-rendered drawing coloured by paint classes. Use them as they are; extend the paint in `tokens.json` (group `paint`) and `paint.css`, never with `fill` attributes or hex values.

### Drawings

- **Paint.** `c-<paint>` fills (`c-wood`, `c-wood2`…`c-wood4`, `c-brass`, `c-chrome`, `c-ink`, `c-tomato`, `c-mustard`, `c-orange`, `c-leaf`, `c-ivory`, `c-label`, `c-vhs`, `c-reel`, `c-tape`, `c-shell-smoke`/`white`/`teal`/`amber` and their `-2`…), `s-<paint>` strokes, `c-pic-*` and `c-bar-1`…`8` for pictures, `t-dial`, `t-label`, `t-micro`, `t-side`, `t-hand`, `t-osd`, `t-plate`, `t-mark`, `t-ident` for lettering (drawing units).
- **Units.** Each drawing has its own coordinates (the room 1600 × 1000, the television 620 × 432 with its screen at 36, 44, 460 × 345, the radio 220 × 138, the recorder 288 × 48, a VHS 188 × 104, a cassette 200 × 128, the picture 640 × 480). A piece placed on a stage is positioned in percentages of it and lettered in `cqw` (the stage is an inline-size container).
- **Ids.** Gradients, patterns and clip paths take ids unique on the page (`Cassette` takes `id`).

### Station mark — `Logo.astro`

The four monoline letters of "ouzx" (196 × 62), stroked in `currentColor` (`o-logo`). No props but `class`. Decorative (`aria-hidden`); give its link a name.

### VHS tape — `Tape.astro`, `Vhs.astro`, `o-vhs-spine`

- `Tape` props: `project` (`ProjectSummary`), `href`, `colourway` (1 blue, 2 rose, 3 mustard, 4 midnight; the shelf uses `index % 4 + 1`, keep that order so a project's sleeve and its television accent match), `label` (`m.tape_label`). The whole tape is one link (`o-tape`); its slot renders under the sleeve, inside the link (a ledge, a caption). The sleeve prints the cover in its duotone (or the station mark without one), the title (smaller past nine characters), the summary's first sentence and the year. Hover: the sleeve leans, the tape rises out of it.
- `Vhs` props: `label`. The cassette alone (188 × 104), for drawings and transitions.
- Spine, for a cabinet: `<span class="o-vhs-spine" aria-hidden="true"><span>VHS</span><b>{title}</b><span>SP</span></span>`, inside the link that names the project.
- `Spine.astro` (`modules/portfolio`) is that spine as the cabinet draws it (`cab-spine`: the VHS mark boxed, the label's red line, a brass star when `featured`), and the tape in the VCR's slot.

### Cassette — `Cassette.astro`, `o-case-spine`

- `Cassette` props: `id` (unique), `title` (felt-tip label; none on a blank), `shell` (`smoke | white | teal | amber`), `stripe` (`tomato | mustard | orange`), `strip` (`[m.tv_side_a, "C-60"]`), `rolling` (reels turn: recording or playing). The reels also turn when its link is hovered (`a:hover > .o-cassette`). The rack cycles shells and stripes by position.
- Case spine, for a rack: `<span class="o-case-spine" data-band="tomato | mustard | orange" aria-hidden="true"><i></i><b>{title}</b><span>C-60</span></span>`, inside the link that names the post.

### Embossed tag — `LabelTag.astro`, `o-tags`

Props: `text`, `colourKey` (the tag's slug: picks blue, red, black or green tape, the same everywhere), `href`, `current` (`aria-current="page"`, outlined in gold). Letters are punched one by one in capitals for the page's language (Turkish İ); assistive tech reads the words. `TagList.astro` lists them in `o-tags`. The label maker on tag pages punches these letters into a strip (prototype).

### Television — `TvScreen.astro`, `shared/tv/tv.ts`, `shared/tv/station.ts`

- **Markup.** `TvScreen` renders the picture tube (`o-tube`, `[data-tv]`) with the station ident's last frame as its still (`StillFrame.astro`) under glass (`o-glass`). A page can slot its own still instead (the VCR slots the project's cover); hide it under the canvas with `.o-tube > canvas ~ <its class>`. Place it on a cabinet (`TvBody.astro`'s screen is 36, 44, 460 × 345 of 620 × 432) with a class that sets its box and corner radius. At rest, and for every visitor without motion, that still is the picture.
- **Loading.** Only pages that show a set import the television, from a script that runs `afterFirstPaint` and checks `motionAllowed()`; on `motionchange` to calm, `destroy()` it. The home page's loader is `modules/home/room/room.ts`.
- **API.** `mountTelevision(slot, { onGlow, onScene })` puts the canvas over the still and returns:

| Member | Does |
| --- | --- |
| `play(scenes, { at, burst, silent })` | Plays a list of scenes in a loop; a burst of snow first unless `silent` |
| `burst(ms)` | Snow and a rolling picture, as when the channel turns |
| `power(on, { instant, speed })` | Warms the tube up (the picture opens from a line) or switches it off |
| `setSnow(0–1)` | Snow that stays: a channel with no station (404) |
| `setHold(speed)` | Vertical roll in screens a second: a set that lost its hold (500) |
| `setFx({ track, vhs })` | Tape faults: tracking noise, the head-switching band (the VCR) |
| `setOsd({ mode, counter, sticky })` | The on-screen display: `PLAY`, `FF`, `REW`, `STOP`, `PAUSE`, `LOAD` and the tape counter |
| `resize(zoom)` | Matches the canvas to the tube; `zoom` raises the resolution for a close camera |
| `destroy()` | Stops the set and removes its canvas |
| `onGlow([r, g, b])` | About 15 times a second: the picture's average colour, for lighting a room |
| `onScene(label)` | Each scene's label as it starts ("On the set now:") |

- **Scenes.** A scene is `{ label, dur, enter?, draw(ctx, t) }`, drawn on the 640 × 480 signal every frame at `t` seconds. Draw with the helpers `tv.ts` exports: `W`, `H`, `seg`, `ease`, `rgba`, `paint`, `picture`, `font.display/label/led/mono`, `spaced`, `wrap`, `cover`, `drawMark`. Colours from `paint` and `picture` only.
- **The station.** `station.ts` reads the page's JSON island (`<script type="application/json" data-station>`, words as Paraglide messages, `<` escaped) and builds the programmes: `showreel` (ident, name, a preview per tape, the posts' J-card when there are posts), `tonight`, `testcard`, `snow`. The VCR page adds its chapter scenes; the off-air pages their no-signal and stand-by cards (prototype).

### Cabinets — `TvBody.astro`, `RadioBody.astro`, `VcrBody.astro`

The television (620 × 432, channel dial `.tv-knob` turned with `transform="rotate(angle)"`, channel `n` at `-135 + (n - 2) × 270 / 11`), the radio (220 × 138) and the recorder (288 × 48), as `<g>` content for an `<svg>` or a stage: wrap them in `<svg viewBox="0 0 620 432">` to stand alone.

### Test card — `TestCard.astro`

The station's test card in SVG (640 × 480, `role="img"`, `m.testcard_label`). Its clock (`[data-clock]`) is filled by the footer's script. Use it inside an `o-tube` for a set showing the card; the footer's little set (`o-set-mini`) goes dark with a dot under `html.calm`.

### Sound — `shared/sound/sound.ts`, `effects/sound.ts`

Off until the masthead's switch; every call is silent otherwise. `play(cue)` with `click`, `key`, `clunk` (a cassette into the deck), `degauss` (a tube warming), `chime` (a station found, a message sent); `click()`, `chime()`; `hiss(seconds)` (static between channels); `motor(seconds)` (a tape transport); `radio(detune 0–1)` and `radioStop()` (the radio between stations). The voices are presets in `effects/sound.ts`. Keys, toggles, the language slide, the power key, tapes and tags click on press already (`SoundSwitch.astro`).

## Few and none: the empty states

Production shows one or two projects and no posts for a while. A short shelf and an empty rack are designed states, not gaps; `/portfolio` and `/blog` follow them.

- **A short shelf** (one or two tapes, `data-few` on `Shelf.astro`): on wide screens the heading stands beside the shelf, the tapes keep their full size (220 px), and a brass bookend (`shelf-bookend` in a `shelf-bay` as tall as a sleeve's) closes the row on the same ledge. Summaries hide; tags and the "Play tape" cue stay. Never stretch two tapes across a four-tape shelf.
- **An empty rack** (`Rack.astro` without posts): the rack's slots stay, empty, and one blank cassette (white shell, felt-tip `m.rack_empty_label`, reels turning while motion is allowed) records in the middle one; beside it a REC lamp, `m.rack_empty_title`, `m.rack_empty_body` and the feed (`m.rack_empty_feed`, `/{locale}/rss.xml`) so a reader can hear the first one. "See the whole rack" is hidden while the rack is empty. The television skips the posts' J-card, and tonight's listings list the tapes only.
- **An empty cabinet** (`/portfolio` without projects, `data-empty` on `Cabinet.astro`): the doors stay shut with a note taped across them (`m.portfolio_empty`, felt-tip). With one or two tapes the cabinet is simply that many shelves.
- Every word of these states is a Paraglide message in both languages.

## The tape cabinet and the VCR — `apps/web/src/modules/portfolio`

- **The cabinet** (`Cabinet.astro`, `/portfolio`): one shelf per project in the shelf's order, each with its tape (`Spine`, a link hidden from assistive tech) and an index card (the title is the link, the summary, website, source, reading time, tags). Hovering or focusing the title lifts the tape. The doors swing open on arrival (CSS, only while motion is allowed), not when a tape comes back to its shelf. Each shelf is `#tape-<slug>`.
- **The VCR** (`/portfolio/[slug]`): the header (title-first on phones), the set (`Player.astro`) and the body as a document. `tape.ts` splits the body at its H2s into chapters, anchors them and stamps the tape counter above each (`.vcr-tc`, reading time at the API's 220 words a minute); `counter(seconds)` formats `h:mm:ss`. The page hands the set a JSON island (`script[data-programme]`, `Programme` in `programme.ts`): title, first sentence, cover, colourway, runtime, chapters with their labels and starts.
- **The deck** (`vcr.ts`, loaded by `Player`, for everyone with JavaScript): previous and next chapter (the channel dial is next too), PLAY scrolls at reading speed so the counter runs a second a second, eject is a link to the tape's shelf. Its display shows the counter and the transport (`PLAY`, `FF`/`REW` when scrolling fast, `STOP` at the end). Without JavaScript the keys stay hidden and eject still works. On phones, once the set has scrolled away, a bar at the bottom (`.vcr-mini`) keeps the counter, the chapter and the keys while the document is on screen.
- **The set** (`vcr-tv.ts`, after first paint, only while motion is allowed): a blue screen while the tape loads, then the title card and one lower third per chapter (`scenes.ts`, the sleeve's colourway), the on-screen display, tracking noise while winding. At rest the tube shows the cover.
- **hyper-sync** (`hyper-sync.ts`, keyed by the slug on the page): a simulated 65-LED strip at 55 frames a second lights the wall behind the set (`.vcr-wall`); the remote's keys (`aria-pressed`) pick its effect, screen sync samples the picture's edges; its four chapters have their own pictures. The remote shows only while the set is on.
- **Between the two pages** (cross-document View Transitions): the cabinet names the pulled tape `tape` in `pageswap`; on the VCR page the (unseen) tape in the slot carries the name, and on the way back the shelf that is the eject link's `:target` does. Nothing is named without motion, so pages only cross-fade.
- **Budget:** the deck, the set's programme and hyper-sync's strip, 7 kB (`.size-limit.json`).
