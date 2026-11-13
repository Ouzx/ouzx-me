# Components · The living room

## Strategy

- **Behaviour from Base UI, looks from us.** `@base-ui/react` keeps providing the accessible behaviour that is hard to get right: focus traps, dialogs, menus, select, tooltips, toasts. Our components wrap its primitives and style them with the skin's tokens. Plain controls (links, buttons, fields, switches) are native elements.
- **Where they live.** The class contract is `src/styles/kit.css` (`o-*` classes) and `src/styles/paint.css` (the drawings' `c-*`, `s-*`, `t-*`). Public pages are Astro markup on those classes, so they render without hydration; the React kit in `src/kit/` (`@orkide/ui/kit/<name>`) wraps Base UI with the same classes for islands and the admin. The set's pieces are Astro components in `apps/web/src/shared/set`, and the television in `apps/web/src/shared/tv`.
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
| Success | Lamp turns `ok`; label or screen says what happened |
| Error | Message under the part in `danger` (on the set: `gold-ink`; on the message pad: `pad-print`), linked with `aria-describedby`; the part keeps its value |
| Reduced motion | Nothing moves; hover and press change colour only (`--o-reduced-feedback`) |

## Interface parts

| Part | Classes | Notes |
| --- | --- | --- |
| Key | `o-key`, `o-key-signal`, `o-key-ghost`, `o-key-danger`, `o-key-sm`, `o-key-lg`, `o-key-icon`; `o-link` | A piano key lettered in Michroma caps. Labels wrap (balanced) rather than widen a form. `[aria-pressed]`/`[aria-current]` light its `o-lamp`. React: `Button` (`default` is the signal key). |
| Slide | `o-langsw` with links or buttons and `o-langsw-track`, in the footer's `o-switches` | The language (`LocaleSwitch.astro`): each language is a link to this page's alternate; the knob sits on the current side (`data-position`). Day and night (`ThemeSwitch.astro`, `data-daynight`): two buttons with `aria-pressed`; the knob follows `.dark`. |
| Switch | `o-switch` > `o-slot` > `o-thumb` | The admin's slide switches (Base UI `data-checked`). |
| Lamp | `o-lamp`, `data-tone="ok \| warn \| signal \| hot"`, `o-lamp-pulse`; `o-lampline` | A state, never decoration. |
| Power key | `o-power` > `o-lamp`, label | The set's off switch in the footer (`MotionSwitch.astro`): `aria-pressed` true is the set off, `html.calm` (ADR-029). Hidden when the system already reduces motion. |
| Eyebrow, section head, more | `o-eyebrow` (+ `o-badge` for a channel number), `o-shead` > `o-shead-title`, `o-shead-lede`; `o-more` | Michroma caps in the accent text colour; Jost titles; a "see all" with an arrow on a rule. |
| VFD | `o-vfd`, `o-mini` | Cyan readout on glass (`led` on `screen`). |
| Display | `o-display`, `o-readout` | A screen on glass: the admin's screens, the empty states. |
| Panel, unit, meter | `o-panel`, `o-status`; `o-unit`, `o-unit-title`, `o-meter`, `o-lcd`, `o-vu`, `o-vu-col` | Raised paper; the admin's screens on glass. |
| Field | `o-field` > `o-label`, `o-well`, `o-error` | `aria-invalid` rings the well in `danger`. |
| Section head | `o-sec-head`, `o-sec-no`, `o-sec-title` | A numbered head over a rule; `o-sec-title` titles the admin's and the contact form's panels. |
| Admin bay, table, tabs, menus | `o-bay`, `o-bay-link`, `o-mode`; `o-table`; `o-tabs`, `o-tab`; `o-popup`, `o-popup-menu`, `o-item`, `o-backdrop`; `o-check`, `o-skeleton`, `o-avatar` | Paper and ink, Jost text. |
| Close-down | `o-closedown` (with `o-cinema`), `o-closedown-grid`, `o-closedown-text`, `o-closedown-title`, `o-closedown-links`, `o-small` | `SiteFooter.astro`. Its links are gold and underlined, so they read as links on the dark set. |

## The set's pieces

Every piece is a server-rendered drawing coloured by paint classes. Use them as they are; extend the paint in `tokens.json` (group `paint`) and `paint.css`, never with `fill` attributes or hex values.

### Drawings

- **Paint.** `c-<paint>` fills (`c-wood`, `c-wood2`…`c-wood4`, `c-brass`, `c-chrome`, `c-ink`, `c-tomato`, `c-mustard`, `c-orange`, `c-leaf`, `c-ivory`, `c-label`, `c-vhs`, `c-reel`, `c-tape`, `c-shell-smoke`/`white`/`teal`/`amber` and their `-2`…), `s-<paint>` strokes, `c-pic-*` and `c-bar-1`…`8` for pictures, `t-dial`, `t-label`, `t-micro`, `t-side`, `t-hand`, `t-osd`, `t-plate`, `t-mark`, `t-ident` for lettering (drawing units).
- **Units.** Each drawing has its own coordinates (the room 1600 × 1000, the television 620 × 432 with its screen at 36, 44, 460 × 345, the recorder 288 × 48, a VHS 188 × 104, a cassette 200 × 128, the picture 640 × 480). A piece placed on a stage is positioned in percentages of it and lettered in `cqw` (the stage is an inline-size container).
- **Ids.** Gradients, patterns and clip paths take ids unique on the page (`Cassette` takes `id`).

### Station mark — `Logo.astro`

The four monoline letters of "ouzx" (196 × 62), stroked in `currentColor` (`o-logo`). No props but `class`. Decorative (`aria-hidden`); give its link a name.

### VHS tape — `Tape.astro`, `Vhs.astro`, `o-vhs-spine`

- `Tape` props: `project` (`ProjectSummary`), `href`, `colourway` (1 blue, 2 rose, 3 mustard, 4 midnight; the shelf uses `index % 4 + 1`, keep that order so a project's sleeve and its television accent match), `label` (`m.tape_label`). The whole tape is one link (`o-tape`); its slot renders under the sleeve, inside the link (a ledge, a caption). The sleeve prints the project's logo in its duotone (or the first letter of its title without one), the title (smaller past nine characters), the summary's first sentence and the year. Hover: the sleeve leans, the tape rises out of it.
- `Vhs` props: `label`. The cassette alone (188 × 104), for drawings and transitions.
- Spine, for a cabinet: `<span class="o-vhs-spine" aria-hidden="true"><span>VHS</span><b>{title}</b><span>SP</span></span>`, inside the link that names the project.
- `Spine.astro` (`modules/portfolio`) is that spine as the cabinet draws it (`cab-spine`: the VHS mark boxed, the label's red line, a brass star when `featured`), and the tape in the VCR's slot.

### Cassette — `Cassette.astro`, `o-case-spine`

- `Cassette` props: `id` (unique), `title` (felt-tip label; none on a blank), `shell` (`smoke | white | teal | amber`), `stripe` (`tomato | mustard | orange`), `strip` (`[m.tv_side_a, "C-60"]`), `rolling` (reels turn: recording or playing). The reels also turn when its link is hovered (`a:hover > .o-cassette`). A post's shell and stripe come from `cassetteLook(post.id)` (`shared/set/cassette-look.ts`), so the same post wears the same cassette on the home rack, the blog's rack and in the deck, in both languages.
- Case spine, for a rack: `<span class="o-case-spine" data-band="tomato | mustard | orange" aria-hidden="true"><i></i><b>{title}</b><span>C-60</span></span>`, inside the link that names the post.

### Embossed tag — `LabelTag.astro`, `o-tags`

Props: `text`, `colourKey` (the tag's slug: picks blue, red, black or green tape, the same everywhere), `href`, `current` (`aria-current="page"`, outlined in gold). Letters are punched one by one in capitals for the page's language (Turkish İ); assistive tech reads the words. `TagList.astro` lists them in `o-tags` (`current`: the slug of the tag whose page this is). The label maker on tag pages punches these letters into a strip (below).

### The blog's rooms — `apps/web/src/modules/blog`

Styles in `blog.css`; every word is a Paraglide message (`blog_*`, `rack_*`); the device lettering (`REW`, `FF`, `EJECT`, `C-60`, `REC`) stays as printed.

- **Rack** (`CassetteRack.astro`, `blog-rack`): a dark wall between chrome rails, a chrome shelf under each slot. A slot (`blog-slot`, `data-band` = the stripe) holds the case's spine (`o-case-spine`) and a J-card (`blog-jcard`: the stripe along its top, title link, summary, date, running time, category, labels). The title link covers the whole slot; labels sit above it. Hover or focus pulls the case out (colour only when motion is off). Props: `posts`, `showCategory`, `currentTag`. With no posts it is the empty rack (below).
- **Rack head** (`RackHead.astro`): eyebrow, title, lede, then the filters as links, never client-side state: the categories as divider tabs (`blog-tab`) and the labels on the cassettes shown. An empty rack has no filters.
- **Divider** (category pages, `blog-divider`): a manila card with a printed tab (`m.blog_category`), the category as the H1, then its cassettes and "See the whole rack".
- **Label maker** (`LabelMaker.astro`, tag pages): the machine (300 × 150, `c-case` with its letter wheel) and the tag punched into a strip of its tape as the H1 (`LabelTag` inside `blog-strip`, one line, sized by the name's length through `data-fit`). While motion is allowed the strip is punched again letter by letter as the page opens, the wheel turning to each letter; at rest it is printed.
- **Deck** (`Deck.astro`, `PostPage.astro`): the post's cassette in a deck (the station mark, the window, a tape counter, REW, FF and EJECT keys) and the J-card with the tracklist. `tracks.ts` (`sideA`) gives every H2 of the post an id and a track mark (`A2 · 0:16`, drawn before the heading); start times share out the running time by words. The tracklist links to the headings and EJECT links to the rack, so both work without JavaScript; the deck's script opens the J-card on wide screens, marks the track playing (`aria-current`), shows REW and FF (previous and next track) and, while motion is allowed, turns the reels and the counter with reading progress. Wide screens keep the deck sticky beside the post; phones put the title, summary and facts first, then the deck, then the post. The end of the side lists the latest other posts as spines.

### Television — `TvScreen.astro`, `shared/tv/tv.ts`, `shared/tv/station.ts`

- **Markup.** `TvScreen` renders the picture tube (`o-tube`, `[data-tv]`) with the station ident's last frame as its still (`StillFrame.astro`) under glass (`o-glass`). A page can put its own still in the default slot instead (the VCR slots the project's cover; the off-air pages an `<svg>` of 640 × 480 with the no-signal and stand-by cards); hide it under the canvas with `.o-tube > canvas ~ <its class>`. Place it on a cabinet (`TvBody.astro`'s screen is 36, 44, 460 × 345 of 620 × 432) with a class that sets its box and corner radius. At rest, and for every visitor without motion, that still is the picture.
- **Loading.** Only pages that show a set import the television, from a script that runs `afterFirstPaint` and checks `motionAllowed()`; on `motionchange` to calm, `destroy()` it. The home page's loader is `modules/home/room/room.ts`.
- **API.** `mountTelevision(slot, { onGlow, onRest, onScene })` puts the canvas over the still and returns:

| Member | Does |
| --- | --- |
| `play(scenes, { at, burst, once, silent })` | Plays a list of scenes in a loop; a burst of snow first unless `silent`; `once` plays them through and holds the last at its `rest` |
| `burst(ms)` | Snow and a rolling picture, as when the channel turns |
| `power(on, { instant, speed })` | Warms the tube up (the picture opens from a line) or switches it off |
| `setSnow(0–1)` | Snow that stays: a channel with no station (404) |
| `setHold(speed)` | Vertical roll in screens a second: a set that lost its hold (500) |
| `setFx({ track, vhs })` | Tape faults: tracking noise, the head-switching band (the VCR) |
| `setOsd({ mode, counter, sticky })` | The on-screen display: `PLAY`, `FF`, `REW`, `STOP`, `PAUSE`, `LOAD` and the tape counter |
| `destroy()` | Stops the set and removes its canvas |
| `onGlow([r, g, b])` | About 15 times a second: the picture's average colour, for lighting a room |
| `onScene(label)` | Each scene's label as it starts |
| `onRest()` | A programme played `once` has come to rest |

- **Scenes.** A scene is `{ label, dur, rest?, enter?, draw(ctx, t) }` (`rest`: when its picture is complete), drawn on the 640 × 480 signal every frame at `t` seconds. Draw with the helpers `tv.ts` exports: `W`, `H`, `seg`, `ease`, `rgba`, `paint`, `picture`, `font.display/label/led/mono`, `spaced`, `wrap`, `drawLogo`, `drawMark`, `SLEEVES`. Colours from `paint` and `picture` only.
- **The station.** `station.ts` reads the page's JSON island (`<script type="application/json" data-station>`, words as Paraglide messages, `<` escaped) and builds `programmes`, one per slide of the living room's set: the station (the ident, then the name), a preview per tape, the posts' J-card when there are posts. The VCR page adds its chapter scenes. `testcard` is exported on its own: the off-air 404 tunes to it.

### The living room's set — `modules/home/Room.astro`, `room/*`

- **The stage fits the screen.** The room is drawn on a 1600 × 1000 stage; what must stay in view (the television, the table, the couch with the cat) is a box on it that the stage is scaled to fit in the free part of the frame (beside the words on wide screens, above them on narrow ones), and the wall and the floor are drawn far past the stage, so nothing important is ever cropped. Everything on the stage is placed in stage units with `--u` (`room.css`). On phones the couch comes forward beside the table so the television stays large.
- **Drawings.** `RoomBack` (wall, floor, rug, window, clock), `RoomMid` (sideboard with a vase, books and the lamp; the television on its stand), `RoomFront` (the coffee table in the room's perspective, `perspective.ts`, with the coffee and the films on tape; their titles are Paraglide messages), `RoomCouch` (the couch, built from boxes turned 45°, and the cat: its tail sways and it breathes while motion is allowed), `RoomNight`.
- **The television is a slider.** Its programmes are stills in a native scroll-snap list inside the tube (`room-slides`; one `li` per programme with `data-label`): the station's ident, a project per tape (its logo on the sleeve's paper and a lower third; the whole picture links to the project), the posts' J-card (links to `#writing`). It swipes and scrolls without JavaScript. `room.ts` adds, for every visitor: the set's keys under the dial (previous and next, round the dial), the arrow keys, Home and End while it has focus, dragging with a mouse, the lamps under the screen (one per programme), the dial and the eyebrow's channel number, and the words under the title (`data-now`: the programme and `n/N`, announced once the visitor drives). Programmes off screen are `inert`. While motion is allowed the live picture (`room-tv.ts`) plays the programme inside its slide (a swipe carries it away) and moves on a few seconds after each comes to rest; it stops for good once the visitor uses a control or focuses the set, and pauses under the pointer.

### Door — `modules/home/rooms/Door.astro`

A threshold between two rooms of the house: a band of wall (`clamp(300px, 54svh, 540px)`) with a doorway standing on the floor, a light switch beside it. Props: `variant` (`inside`, a teak door with two panels; `front`, the mustard front door with three staggered windows and a letter slot, opening onto the sky, the lawn and the path), `class`. As the doorway comes up the screen the door swings open (a CSS view timeline, `entry 20%` to `cover 50%`) and the next room's light spills onto the floor; scrolling back closes it. No JavaScript, no pinning: the page scrolls as it always does. Without scroll-driven animations, with reduced motion or `html.calm`, the door stands open. A room sets the colours on it or an ancestor: `--door-wall`, `--door-floor` (the room being left), `--door-room`, `--door-room-floor`, `--door-light` (the next room and its light), `--door-paint` (the front door). Decorative (`aria-hidden`).

### Cabinets — `TvBody.astro`, `VcrBody.astro`

The television (620 × 432, channel dial `.tv-knob` turned with `transform="rotate(angle)"`, channel `n` at `-135 + (n - 2) × 270 / 11`) and the recorder (288 × 48), as `<g>` content for an `<svg>` or a stage: wrap them in `<svg viewBox="0 0 620 432">` to stand alone.

### Off-air set — `modules/offair/OffAir.astro`

The 404 and the 500: the television (`TvBody` with a `TvScreen` over its screen) in the darkened room (`o-cinema`), the words beside it and the ways out as keys.

- Props: `code` (`404 | 500`), `title`, `lede`, `actions` (`{ href, label }[]`, the first is the signal key). It reads no API and no content, so the 500 renders when they are broken.
- **At rest** (no script, reduced motion, `html.calm`): the still. A 404 is channel 13 with nothing on it (`NoSignal.astro`: SVG turbulence for snow over the ghost of the colour bars, "NO SIGNAL", the channel; the cabinet's dial is turned to 13); a 500 is the station's stand-by slide (`StandBy.astro`: a sunburst behind the mark, "Technical difficulties", "Please stand by", a clock).
- **Warm** (`offair.ts` after first paint, while `motionAllowed()`; `offair-tv.ts`): the set plays the same picture live and a knob appears (a native range input, `hidden` until then): the 404's fine tuning clears the snow (`setSnow`) towards the test card near 63 of 100; the 500's vertical hold steadies the roll (`setHold`) near the middle. When the picture locks, the lamp under the knob lights and the input's `aria-valuetext` reads the lamp's words.
- The still is `display: none` once the canvas runs: an SVG turbulence filter paints even under `visibility: hidden`.

### Telephone — `modules/contact/Telephone.astro`, the message pad

The contact page (`/contact`): a red rotary telephone (260 × 214) on a teak side table with a spike beside it, and the message pad that is the form (`contact-form.tsx`). The drawing is decoration (`aria-hidden`).

- **State.** The page's `.contact` carries `data-call`: the island sets `dialling` while a message is on its way (the handset lifts, the finger wheel dials 4, 7, 2 in CSS), `sent` when it arrived (a slip drops onto the spike; the pad shows the thanks and takes focus), `failed` or `idle` otherwise. Reduced motion keeps the end states without the movement.
- **The pad** (`o-pad`, `o-pad-sheet`, `o-pad-head`, `o-pad-row` in the kit) is an object with its own paint, the same in both lights: `pad`, `pad-2` (the sheets under it), `pad-print` (its red printing and its errors, 4.8:1), `pad-ink` (labels and rules, 5.8:1), written on in `biro` (also its focus ring, 10:1). Fields are underlined lines in Caveat Brush, labels in Michroma; "From" and "Reply to" carry the field's plain name for assistive tech. The submit key stays on the wall, under the pad.

### Test card — `TestCard.astro`

The station's test card in SVG (640 × 480, `role="img"`, `m.testcard_label`). Its clock (`[data-clock]`) is filled by the footer's script. Use it inside an `o-tube` for a set showing the card; the footer's little set (`o-set-mini`) goes dark with a dot under `html.calm`.

## Few and none: the empty states

Production shows one or two projects and no posts for a while. A short shelf and an empty rack are designed states, not gaps; `/portfolio` and `/blog` follow them.

- **A short shelf** (one or two tapes, `data-few` on `Shelf.astro`): on wide screens the heading stands beside the shelf, the tapes keep their full size (220 px), and a brass bookend (`shelf-bookend` in a `shelf-bay` as tall as a sleeve's) closes the row on the same ledge. Summaries hide; tags and the "Play tape" cue stay. Never stretch two tapes across a four-tape shelf.
- **An empty rack** (`Rack.astro` without posts): the rack's slots stay, empty, and one blank cassette (white shell, felt-tip `m.rack_empty_label`, reels turning while motion is allowed) records in the middle one; beside it a REC lamp, `m.rack_empty_title`, `m.rack_empty_body` and the feed (`m.rack_empty_feed`, `/{locale}/rss.xml`) so a reader can hear the first one. "See the whole rack" is hidden while the rack is empty. The television skips the posts' J-card, and tonight's listings list the tapes only.
- **The blog's empty rack** (`CassetteRack.astro` without posts, on `/blog`, a category's or a tag's page): the same idea in the rack's materials: the blank cassette recording in the first slot, a J-card beside it with the REC lamp, `m.rack_empty_title`, `m.rack_empty_body` and the feed, and two empty slots under it. The rack head shows no filters.
- **An empty cabinet** (`/portfolio` without projects, `data-empty` on `Cabinet.astro`): the doors stay shut with a note taped across them (`m.portfolio_empty`, felt-tip). With one or two tapes the cabinet is simply that many shelves.
- Every word of these states is a Paraglide message in both languages.

## The tape cabinet and the VCR — `apps/web/src/modules/portfolio`

- **The cabinet** (`Cabinet.astro`, `/portfolio`): one shelf per project in the shelf's order, each with its tape (`Spine`, a link hidden from assistive tech) and an index card (the title is the link, the summary, website, source, reading time, tags). Hovering or focusing the title lifts the tape. The doors swing open on arrival (CSS, only while motion is allowed), not when a tape comes back to its shelf. Each shelf is `#tape-<slug>`.
- **The VCR** (`/portfolio/[slug]`): the header (title-first on phones), the set (`Player.astro`) and the body as a document. `tape.ts` splits the body at its H2s into chapters, anchors them and stamps the tape counter above each (`.vcr-tc`, reading time at the API's 220 words a minute); `counter(seconds)` formats `h:mm:ss`. The page hands the set a JSON island (`script[data-programme]`, `Programme` in `programme.ts`): title, first sentence, logo, colourway, runtime, chapters with their labels and starts.
- **The deck** (`vcr.ts`, loaded by `Player`, for everyone with JavaScript): previous and next chapter (the channel dial is next too), PLAY scrolls at reading speed so the counter runs a second a second, eject is a link to the tape's shelf. Its display shows the counter and the transport (`PLAY`, `FF`/`REW` when scrolling fast, `STOP` at the end). Without JavaScript the keys stay hidden and eject still works. On phones, once the set has scrolled away, a bar at the bottom (`.vcr-mini`) keeps the counter, the chapter and the keys while the document is on screen.
- **The set** (`vcr-tv.ts`, after first paint, only while motion is allowed): a blue screen while the tape loads, then the title card and one lower third per chapter over the logo on the sleeve's paper (`scenes.ts`, the sleeve's colourway), the on-screen display, tracking noise while winding. At rest the tube shows the cover.
- **hyper-sync** (`hyper-sync.ts`, keyed by the slug on the page): a simulated 65-LED strip at 55 frames a second lights the wall behind the set (`.vcr-wall`); the remote's keys (`aria-pressed`) pick its effect, screen sync samples the picture's edges; its four chapters have their own pictures. The remote shows only while the set is on.
- **Between the two pages** (cross-document View Transitions): the cabinet names the pulled tape `tape` in `pageswap`; on the VCR page the (unseen) tape in the slot carries the name, and on the way back the shelf that is the eject link's `:target` does. Nothing is named without motion, so pages only cross-fade.
- **Budget:** the deck, the set's programme, hyper-sync's strip and the shared television (`tv.*.js`), 13 kB (`.size-limit.json`).
