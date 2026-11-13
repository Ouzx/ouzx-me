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
| Footer | `od-*` in `shared/components/footer/footer.css`, `o-small` | `SiteFooter.astro`, the outdoors (see The footer, below). Its links are underlined in the scene's accent. The close-down classes (`o-closedown*`) are no longer used by the footer. |

## The set's pieces

Every piece is a server-rendered drawing coloured by paint classes. Use them as they are; extend the paint in `tokens.json` (group `paint`) and `paint.css`, never with `fill` attributes or hex values.

### Drawings

- **Paint.** `c-<paint>` fills (`c-wood`, `c-wood2`…`c-wood4`, `c-brass`, `c-chrome`, `c-ink`, `c-tomato`, `c-mustard`, `c-orange`, `c-leaf`, `c-ivory`, `c-label`, `c-vhs`, `c-reel`, `c-tape`, `c-shell-smoke`/`white`/`teal`/`amber` and their `-2`…), `s-<paint>` strokes, `c-pic-*` and `c-bar-1`…`8` for pictures, `t-dial`, `t-label`, `t-micro`, `t-side`, `t-hand`, `t-osd`, `t-plate`, `t-mark`, `t-ident` for lettering (drawing units).
- **Units.** Each drawing has its own coordinates (the room 1600 × 1000, the television 620 × 432 with its screen at 36, 44, 460 × 345, the recorder 288 × 48, a VHS 188 × 104, a cassette 200 × 128, the picture 640 × 480). A piece placed on a stage is positioned in percentages of it and lettered in `cqw` (the stage is an inline-size container).
- **Ids.** Gradients, patterns and clip paths take ids unique on the page (`Cassette` takes `id`).

### Station mark — `Logo.astro`

The four monoline letters of "ouzx" (196 × 62), stroked in `currentColor` (`o-logo`). No props but `class`. Decorative (`aria-hidden`); give its link a name.

### The tape maker — ouzx magnetic

The house's tapes and cassettes come from its own maker, **ouzx magnetic**: the station mark (`Logo.astro`, the four monoline letters) is the maker's mark, "Magnetic" its line, lettered as printed (it is a brand, not translated). It is printed across a sleeve's top, on a video cassette's shell, on a cassette's label (right of its window) and first on a spine. No real format or maker marks (VHS, TDK, Maxell…) belong on them.

### Video tape — `Tape.astro`, `Vhs.astro`, a spine

- `Tape` props: `project` (`ProjectSummary`), `href`, `colourway` (1 blue, 2 rose, 3 mustard, 4 midnight; the den uses `index % 4 + 1` in the API's order, keep that order so a project's sleeve and its television accent match). The whole tape is one link (`o-tape`); its slot renders under the sleeve, inside the link (a key, a caption). The sleeve prints the maker's line (`o-sleeve-top`: the mark, "Magnetic"), the project's logo in its duotone (or the first letter of its title without one), the title (smaller past nine characters, never under large-text size), the summary's first sentence, the running time (`m.sleeve_runtime`) and the year. A logo at least 2.4 times as wide as it is tall prints on a paper band across the whole sleeve (`o-sleeve-art[data-wide]`), so a wordmark reads large; other logos sit in the square window. Hover: the sleeve leans, the tape rises out of it.
- `Vhs` props: `label`. The cassette alone (188 × 104), the maker's mark on its shell, for drawings and transitions.
- Spine, standing on a shelf (the den, `den-spine`): the link itself, `<a class="o-tape den-spine" data-colourway>`, printed in its sleeve's colourway with the maker's mark across the top over a band and the title down it in the sleeve's ink (AA at any size, ellipsis when long). It is an `o-tape` without a sleeve, so the page transition flies the whole spine into the VCR. Lying flat (`o-vhs-spine`, kit): `<span class="o-vhs-spine" aria-hidden="true"><Logo /><b>{title}</b><span>SP</span></span>` inside the link that names the project, the maker's mark first, then the felt-tip label.

### Cassette — `Cassette.astro`, `o-case-spine`

- `Cassette` props: `id` (unique), `title` (felt-tip label; none on a blank), `shell` (`smoke | white | teal | amber`), `stripe` (`tomato | mustard | orange`), `strip` (`[m.tv_side_a, "C-60"]`), `rolling` (reels turn: recording or playing). The label carries the maker's mark right of the window, "Magnetic" printed small under it. The reels also turn when its link is hovered (`a:hover > .o-cassette`). A post's shell and stripe come from `cassetteLook(post.id)` (`shared/set/cassette-look.ts`), so the same post wears the same cassette in the study and in the deck, in both languages.
- Case spine, for a rack: `<span class="o-case-spine" data-band="tomato | mustard | orange" aria-hidden="true"><i></i><b>{title}</b><span>C-60</span></span>`, inside the link that names the post.

### Embossed tag — `LabelTag.astro`, `o-tags`

Props: `text`, `colourKey` (the tag's slug: picks blue, red, black or green tape, the same everywhere). A label, never a link (tags have no pages). Letters are punched one by one in capitals for the page's language (Turkish İ); assistive tech reads the words. Lists of them go in `o-tags`.

### A post — `apps/web/src/modules/blog`

Styles in `blog.css`; every word is a Paraglide message (`blog_*`); the device lettering (`REW`, `FF`, `EJECT`, `C-60`) stays as printed.

- **Page** (`PostPage.astro`): the deck beside the post, which sits on a sheet of paper (`o-paper o-sheet`) that stands off the wall in both lights. Wide screens give the sheet the larger share (about 64 %) and keep the deck sticky beside it; phones put the deck first, then the sheet. The category (a manila tab, `blog-tab`) and the tags (`LabelTag`) are labels. The end of the side lists the latest other posts as spines and a key back to the writing room (`/{locale}#writing`).
- **Deck** (`Deck.astro`): the post's cassette in a deck (the station mark, the window, a tape counter, REW, FF and EJECT keys lettered at 12 px) and the J-card with the tracklist. `tracks.ts` (`sideA`) gives every H2 of the post an id and a track mark (`A2 · 0:16`, drawn before the heading); start times share out the running time by words. The tracklist links to the headings and EJECT to the writing room, so both work without JavaScript. The reels turn all the time the page is open (`rolling`, CSS, motion allowed). The deck's script opens the J-card on wide screens, shows REW and FF (previous and next track) and plays the side from the moment the page opens, while motion is allowed: the counter runs a second a second, the tape winds from the left reel to the right one and the playing track is marked (`aria-current`). Scrolling into another track moves the tape there; without motion the counter follows the reading. The cassette sits in `[data-piece="cassette"]`, where the page transition lands it.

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

- **Straight on.** Every piece is a front elevation, like a mid-century picture book: no perspective, tilts or three-quarter views. Depth comes from overlap, from standing lower on the floor when nearer, from flat shadows and from the light.
- **The stage fits the screen.** The room is drawn on a 1600 × 1000 stage; what must stay in view (the clock, the television, the table, the armchair with the cat) is a box on it that the stage is scaled to fit in the free part of the frame (beside the words on wide screens, above them on narrow ones), and the wall and the floor are drawn far past the stage, so nothing important is ever cropped. Everything on the stage is placed in stage units with `--u` (`room.css`). On phones the armchair comes forward beside the table, the window side of the room (`.room-side`: the window, the sideboard and its lamp, with their light and dust) moves in behind it and the clock hangs above the pothos, so the television stays large and the lamp in view.
- **Drawings.** `RoomBack` (the starry wallpaper, the floorboards, the braided rug, the window with the town and its clouds, which drift behind the glass only, the curtains, the sunburst clock left of the television), `RoomMid` (the sideboard with a vase, books and the table lamp; the television on its stand with the pothos, the recorder and a few tapes), `RoomFront` (a 1960s boomerang coffee table on three splayed legs with brass shoes, and a cup of coffee whose steam rises), `RoomChair` (a single armchair facing the room, channel-tufted, and the cat asleep on its seat: its tail sways and it breathes while motion is allowed), `RoomNight` (stars, the moon and the town's windows in the glass).
- **Light and dust.** The day and the evening are blend layers over the drawing (`--shade-on`); the table lamp's light (`--lamp`, 1 lit, 0 off, fading) is its bulb, its pool in the evening shade and its dust. Motes spread by a fixed sequence turn in the afternoon light between the window and the armchair, and in the lamp's light after dark. The picture's light (`--tv-glow`, `--tv-tint`, `--tv-amount`) is written by `room-tv.ts` on the two layers that read it, so the room does not restyle with every picture.
- **Pokes** (`shared/set/poke.ts`). Clear buttons over their drawings, above the light so their focus rings read after dark, named by Paraglide messages: the table lamp is a switch (`data-poke="toggle"`, `aria-pressed`; on at rest), the pothos drops a leaf (`room_plant`), the cat twitches an ear, flicks its tail and snores (`room_cat`). A poke plays the drawing's answer through `:has()`; the button's own piece (the leaf, the snore) runs longest, so its `animationend` clears `data-poked`. Without motion only the lamp answers.
- **The television is a slider.** Its programmes are stills in a native scroll-snap list inside the tube (`room-slides`; one `li` per programme with `data-label`): the station's ident, a project per tape (its logo on the sleeve's paper and a lower third; the whole picture links to the project), the posts' J-card (links to `#writing`). It swipes and scrolls without JavaScript. `room.ts` adds, for every visitor: the set's keys under the dial (previous and next, round the dial), the arrow keys, Home and End while it has focus, dragging with a mouse, the lamps under the screen (one per programme), the dial and the eyebrow's channel number, and the words under the title (`data-now`: the programme and `n/N`, announced once the visitor drives). Programmes off screen are `inert`. While motion is allowed the live picture (`room-tv.ts`) plays the programme inside its slide (a swipe carries it away) and moves on a few seconds after each comes to rest; it stops for good once the visitor uses a control or focuses the set, and pauses under the pointer.

### Door — `modules/home/rooms/Door.astro`, `DoorPaper.astro`, `door.css`

A passage between two rooms of the house, scrolled through. Props: `from` (`living | den | study | records`, the room being left: its paper is on the wall) and `to` (`den | study | records`, or `outside` for the front door). Decorative (`aria-hidden`): every room has its own heading.

- **The passage** (scroll-driven animations and motion allowed). The section is `100lvh + 150svh` tall and its stage stays on screen under the masthead (sticky) while a view timeline (`--door`, inset by the masthead, `contain`) runs over the stretch the stage is held: the leaving room's wall comes closer until the door fills the screen (0–38 %), the door swings open (its width follows a steady turn) onto the next room's paper and light (38–62 %), and we pass through as the next room's paper settles at its own scale (62–100 %); the room itself follows. Only `scale`, `translate` and `opacity` move, on the compositor: no script, no wheel handling, the page's own scroll. The rooms' anchors land at each room's start (the door's last frame above it is the same paper).
- **At rest** (no `animation-timeline`, as in Firefox; reduced motion; `html.calm`): a band (`clamp(260px, 46svh, 460px)`) of the leaving wall with the door standing open and the next room's light through it.
- **Geometry.** Shares of the stage's height (`cqh`): the doorway's height `--dh`, its centre `--cy`, its width `--dw`, the casing `--case`, the floor line `--fl`.
- **Light.** The leaving room's shade (a multiply vignette by day, dusk after dark) on its wall and floor; the next room's light (`--door-light`) through the doorway, in a line under the shut door, on the floor as the door opens, with dust turning in it while motion is allowed.
- **Colours.** `DoorPaper` draws each room's paper as the room has it (the living room's stars, the den's rings, the study's stripes, the record room's lattice) with `.door-paper-<room>` (`background`, `--door-print`). The door's class names the next room: `door-to-den`, `door-to-study`, `door-to-records`, `door-out`, which set `--door-flood` (the room's wall as it begins; after dark about a quarter of its paint) and `--door-light`. A room that changes its paper or its colours updates its pattern and these classes.
- **The front door** is teal inside, as it is from the garden: three staggered lights, a brass letter slot and the knob on the left (it hinges on the right), a coir mat. It opens onto the sky (the sun and clouds by day, the moon and stars at night), a fence, the lawn and stepping stones; its flood is the sky (`--o-sky`), so the outdoors (the footer) begins where it ends.

### Cabinets — `TvBody.astro`, `VcrBody.astro`

The television (620 × 432, channel dial `.tv-knob` turned with `transform="rotate(angle)"`, channel `n` at `-135 + (n - 2) × 270 / 11`) and the recorder (288 × 48), as `<g>` content for an `<svg>` or a stage: wrap them in `<svg viewBox="0 0 620 432">` to stand alone.

### Off-air set — `modules/offair/OffAir.astro`

The 404 and the 500: the station's test card (`TestCard`) on its little set (`offair-set`: a bezel around a 4:3 `o-tube`, as the close-down showed it) in the darkened room (`o-cinema`), its clock telling the time, the words beside it and the ways back into the house as keys.

- Props: `code` (`404 | 500`), `title`, `lede`, `actions` (`{ href, label }[]`, the first is the signal key). It reads no API and no content, so the 500 renders when they are broken.

### Message pad — `modules/contact/contact-form.tsx`

The contact form, in the footer's garden (`#contact`, see below).

- **State.** The island sets `data-call` on its room: `dialling` while a message is on its way, `sent` when it arrived (the pad shows the thanks and takes focus), `failed` or `idle` otherwise; the garden's mailbox follows it.
- **The pad** (`o-pad`, `o-pad-sheet`, `o-pad-head`, `o-pad-row` in the kit) is an object with its own paint, the same in both lights: `pad`, `pad-2` (the sheets under it), `pad-print` (its red printing and its errors, 4.8:1), `pad-ink` (labels and rules, 5.8:1), written on in `biro` (also its focus ring, 10:1). Fields are underlined lines in Caveat Brush, labels in Michroma; "From" and "Reply to" carry the field's plain name for assistive tech. The submit key stays on the wall, under the pad.

### Test card — `TestCard.astro`

The station's test card in SVG (640 × 480, `role="img"`, `m.testcard_label`). Its own script fills the clock (`[data-clock]`) with the local time once the card is on screen, ticking while it stays there and motion is allowed. Use it inside an `o-tube` for a set showing the card (the off-air pages); the footer's little set (`o-set-mini`) goes dark with a dot under `html.calm`.

### Radio — `apps/web/src/shared/radio`

The masthead's radio (`Radio.astro`, after the rooms; on the phones' and small tablets' two-row masthead, beside the brand). A teak tabletop set drawn front on (120 × 44): gold grille cloth, the dial and its needle, a pilot lamp, feet.

- **Controls.** The set is the power key (`button`, `aria-pressed`, `m.radio_label`); the chrome knob on its right (`m.radio_next`) tunes to the next song and switches the set on. While it plays (`[data-on]`), the dial and the lamp glow and a paper tag hangs under the masthead (`radio-tag`, `aria-live="polite"`): "Now playing", the title (a link to its source page), the artist and the licence (a link to its deed). The needle and the knob follow `--station` (0–1), set from the script.
- **Behaviour** (`radio.ts`, inlined into the page, about 1 kB compressed). Off until the visitor switches it on, never autoplaying; the audio element and its file are only made then. The tab's session (`sessionStorage`) remembers on or off, the song and the position, so the music carries on from page to page; a new visit starts off, and a browser that blocks the resumed play leaves it off. The first song is picked at random, the rest follow in order and round again. Hidden without scripting.
- **Playlist** (`playlist.ts`). Each track: title, artist, licence (`CC BY 4.0` or `CC0 1.0`), its source page and `src`, the file in R2 behind the media route (`/api/media/<sha256>.mp3`): Safari plays audio only from a server that answers Range requests, and Workers Static Assets does not. A track without `src` is not on the air; the masthead renders the radio only when one is.

## The den and the study — `apps/web/src/modules/home/rooms`

Two rooms of the house on the home page, after the living room: every published project and every post, each room drawn like the living room (cut-paper drawings, blend layers for the light, `--shade-on` after dark) with its own character. Styles in `den.css`, `study.css` and `rooms.css` (unlayered); every word is a Paraglide message (`den_*`, `study_*`, and the shelf's and rack's older ones).

- **The den** (`ProjectsRoom.astro`, `#projects`), drawn straight on: avocado wallpaper (`den`, `den-2` paint) over walnut panelling, a flat floor and a ringed rug under a teak cabinet of tapes. Its upper shelf stands the first five projects in the API's order (featured, the owner's order, then the newest) face out (`Tape`), each with its play key on the rail under it (`room-key`, `m.den_play`), and a lava lamp at its end; the lower shelf stands every other project spine out (`den-spine`, an `<ol start="6">`), and two sliding doors close what the spines leave (one door when little is left, none for a sliver; a container query). On the cabinet: the VCR (`VcrBody`) blinking 12:00, a fat lava pot and two film reels; on the floor a snake plant at the left and a camcorder on its tripod at the right. Hover or focus pulls a tape forward: a sleeve leans and its tape rises in front of the cabinet's top, a spine slides up and grows; without motion they stay put (a spine is ringed in gold). Four things answer a poke (`poke.ts`, buttons after the tapes in the focus order): the plant rustles (`m.den_herb`), the pot wobbles (`m.den_pot`), the steel reel spins (`m.den_reel`), the lava lamp switches off and on (`data-poke="toggle"`, `m.den_lava`). Afternoon light falls through a blind with thirty motes of dust turning in it (round at any stretch: zero-length lines with `vector-effect`); after dark the walls go to dusk, a warm light stays on the cabinet and the lava lamp glows. Sizes follow one length, `--tape` (a sleeve's width): on landscape screens the room's height (the heading, the cabinet with what stands on it and the rug make one screen) or its width, so about thirty tapes stay in view; phones take 104 px and scroll sideways. The cabinet keeps the same parts at every count: one tape stands centred on the upper shelf (from its left end on phones), thirty fill both shelves, more make it longer. Each tape's list item is `#tape-<slug>`.
- **The study** (`WritingRoom.astro`, `#writing`, drawings in `rooms/study/`): where the writing is recorded, drawn straight on like a stage set, one screen on desktops whatever the number of posts (up to about 30). Oxblood striped wallpaper (`study`, `study-2`), a teak floor seen from the front with a kilim runner (its eyes and hearts are mask shapes painted in tokens). On the left, under the heading, a wall shelf with the radio-cassette and books over the writing desk with the banker's lamp (on two books), the reel-to-reel recorder and the desk microphone. On the right the teak cassette cabinet, its bays' backs the living room's teal in shadow (`wall-3`): the top shelf shows the three newest posts face out (the `Cassette`, then the title, two lines of summary, the running time with the labels, `LabelTag`, not links, and the play key), a brass picture light over each; the end bay holds a pothos and books. Every older post stands spine out in the rack below, four to a row (`o-cassette st-spine`: the band with the maker's mark, the title in felt-tip on two lines), and books fill the rows the cassettes leave free (container queries show none, one or two rows). Few posts: the first free display bay records the next post (the blank cassette, reels turning), the others hold books. Sizes follow one unit, `--k` (1px on a 1440 × 900 screen, the smaller of the window's width and height), widths `--kw` (its width alone); text keeps a readable floor. Narrow and tall windows put the heading and the gear over the cabinet, the desk's top hung on the wall on brackets; phones stack the newest as cards (the cassette beside the title) over a rack two wide. Each post's place is `#cassette-<slug>` (a bay or a rack slot); a bay's link is named by the title and the key, described by the summary; a spine's link by its title. No sideways scrolling and no script of its own.
- **The study's light and life**: afternoon sun falls from the right with dust turning in it (`.st-sun-motes`); after dark the walls go to dusk, the lamp lights a pool on the desk and the wall with dust in it, the picture lights fall into the bays, the VU meters and the radio's dial glow. While motion is allowed the recorder's reels turn (the emptier one faster), its needles move with the voice and its REC lamp blinks. Pokes (`shared/set/poke.ts`, `study_*` names): the lamp is a switch (`data-poke="toggle"`, on at first: its glass glows, its pool and dust go out when off); the microphone sends rings of sound and the recorder's needles kick; the radio's needle runs along the dial and its speakers thump; a book comes half out of the shelf.
- **Sideways** (`sideways.ts`, `ShelfKeys.astro`, `.sideways` in `rooms.css`): the den's cabinet scrolls sideways natively once it outgrows the screen (the study fits every post in its rack) (touch, trackpad, Shift and the wheel, focus moving from piece to piece) and snaps to each piece; the vertical wheel is never taken. Rewind and fast-forward keys beside the heading page through it (most of a screen per press, then the snap); they show only when the furniture is longer than the room, grey out at the end reached (`aria-disabled`, focus stays) and scroll instantly without motion. An edge with more behind it fades (`data-at`), and the next piece peeks in. Without JavaScript the keys stay hidden and the shelf still scrolls. Script budget 1 kB (`.size-limit.json`).
- **Short and wide windows** (2 : 1 and wider): the heading stands on the wall beside the furniture, so the whole room fits.

## Few and none: the empty states

Production shows one or two projects and no posts for a while. A half-full cabinet and an empty bookcase are designed states, not gaps.

- **A few tapes**: up to five stand face out on the upper shelf and the doors close the lower one; the cabinet stays wide enough for what stands on it, and the keys stay hidden while it fits. With none, a felt-tip note on the upper shelf says the first tapes are still being recorded (`m.den_empty`).
- **No posts**: the cabinet's first display bay is where the blank cassette (white shell, felt-tip `m.rack_empty_label`, reels turning while motion is allowed) records, with a REC lamp, `m.rack_empty_title`, `m.rack_empty_body` and the feed as its key (`m.rack_empty_feed`, `/{locale}/rss.xml`); books fill the rest of the cabinet. The television skips the posts' J-card, and tonight's listings list the tapes only.
- Every word of these states is a Paraglide message in both languages.

## The VCR — `apps/web/src/modules/portfolio`

- **The page** (`/portfolio/[slug]`): the set (`Player.astro`) beside the tape's document, which sits on a sheet of paper (`o-paper o-sheet`: the header with the title and facts, the body, the end of the tape). Wide screens give the sheet the larger share (about 62 %) and keep the set sticky beside it, sized so the deck (and hyper-sync's remote) stay on screen; phones put the set first, then the sheet. `tape.ts` splits the body at its H2s into chapters, anchors them and stamps the tape counter above each (`.vcr-tc`, reading time at the API's 220 words a minute); `counter(seconds)` formats `h:mm:ss`. The page hands the set a JSON island (`script[data-programme]`, `Programme` in `programme.ts`): title, first sentence, logo, colourway, runtime, chapters with their labels and starts. The end of the tape has two keys at 12 px: eject (back to the projects room, `/{locale}#projects`) and the next tape.
- **The deck** (`vcr.ts`, loaded by `Player`, for everyone with JavaScript): the tape plays from the moment the page opens while motion is allowed (the counter runs a second a second, the set plays the chapter the tape is in); PLAY pauses and plays it (`aria-pressed`); previous and next chapter (the channel dial is next too) scroll there. Scrolling into another chapter moves the tape there, scrolling fast winds it (`FF`/`REW`), and a paused tape follows the reading. Its display shows the counter and the transport (`PLAY`, `PAUSE`, `FF`, `REW`, `STOP` at the end). The set's power key (`html.calm`) stops the tape. Without JavaScript the keys stay hidden and eject still works. On phones, once the set has scrolled away, a bar at the bottom (`.vcr-mini`) keeps the counter, the chapter and the keys while the document is on screen. Above the slot, an empty box turned on its side (`.vcr-tape`, `[data-piece="tape"]`) is where a tape lands in the page transition.
- **The set** (`vcr-tv.ts`, after first paint, only while motion is allowed): a blue screen while the tape loads, then the title card and one lower third per chapter over the logo on the sleeve's paper (`scenes.ts`, the sleeve's colourway), the on-screen display, tracking noise while winding. At rest the tube shows the cover.
- **hyper-sync** (`hyper-sync.ts`, keyed by the slug on the page): a simulated 65-LED strip at 55 frames a second lights the wall behind the set (`.vcr-wall`); the remote's keys (`aria-pressed`) pick its effect, screen sync samples the picture's edges; its four chapters have their own pictures. The remote shows only while the set is on.
- **Budget:** the deck, the set's programme, hyper-sync's strip and the shared television (`tv.*.js`), 13 kB (`.size-limit.json`).

## Page transitions — `apps/web/src/shared/transitions`, `motion.css`

Cross-document View Transitions, as an enhancement: browsers without them just navigate. A classic inline script in `<head>` (`transition-script.ts`, hashed into the CSP like the theme script, so `pagereveal` is heard before the first render) names elements through the CSSOM and clears the names after the transition; the HTML stays the same for every visitor.

- **The house** (`house`): leaving the home page through a tape or a cassette that is on screen, the piece flies to the page's player: the tape (`.o-sleeve-tape` inside the `o-tape` link) is pulled from its sleeve, turns flat and slides into the VCR's slot; the cassette (`o-cassette` inside the link) drops into the deck. Coming back to the home page (eject, the masthead, the back button), the piece flies back to its place, scrolled into view in its row when the URL names its room. The room's light dips around the flying piece. About half a second.
- **Any other page change** (`channel`): the old picture folds into a bright line and the new one opens out of it, over the dark of a set between stations (about 0.45 s). The masthead (`view-transition-name: masthead`) stays put.
- **No motion:** the system setting turns transitions off in CSS; the set's power key (`html.calm`) skips them in the script.
- The rooms keep the roots the script looks for: `o-tape` (with `o-sleeve-tape` inside) on the tape's link, `o-cassette` inside the cassette's link (the study's rack spines carry it too, so a spine flies into the deck); the players carry `data-piece`.

## The record room — `apps/web/src/modules/home/rooms`

- **The room** (`RecordsRoom.astro`, `#records`, styles in `records/records.css`), drawn flat from the front and one screen tall on desktop and landscape tablets: mustard wallpaper, a teak floor, a striped rug and a teak sideboard on tapered legs. On it stand two bookshelf speakers (`Speaker.astro`), the turntable (`Deck.astro`: a vertical deck, so the record turns facing the room, label and all, and the arm swings in from its rest beside it), the receiver (`Receiver.astro`, from 44rem), the mushroom lamp (`Lamp.astro`) and a pothos (`Plant.astro`); on phones the lamp and the pothos stand on the speakers. Wide screens hang the window (`Window.astro`, café curtains) on the wall when the room is tall enough; the afternoon beam falls from it onto the turntable, with dust in it. Sizes follow one length, `--lp` (a sleeve's width), worked out from the room's width and the window's height; pieces are placed with `.rr-at` (`--x`, `--y`, `--w` in sleeves). The words keep the page's left edge; on wide screens the card hangs under them.
- **The records** (`records.ts`, newest first) are inside the sideboard: the newest three face out (`RecordSleeve.astro`, the title printed on the sleeve), the rest stand as spines in their record's paint, held up by a brass bookend. When they don't fit they scroll sideways, with previous and next keys under the sideboard (`records-room.ts`, shown only then); sliding doors fill whatever they leave, so one record is a designed state. Each record is a radio button over its sleeve or spine, so picking works without JavaScript: the picked record turns on the turntable (`.rr-disc`, its label drawn once by `RecordArt.astro` and placed with `<use>`), its spine stands proud, and its card hangs on the wall (title, date, what it was for, the note and the "Open the design ↗" key). Card and disc sit in the record's list item but are positioned against the set (`.rr-set`), so nothing between them may be positioned. The script plays the arrival again on every pick (the record drops on, the arm swings over) and pauses the record off screen.
- **Things to poke** (`shared/set/poke.ts`): the speaker (its cones push, rings of sound spread), the lamp (the shade wobbles and the light flickers), the pothos (it sways).
- **Light:** the afternoon falls off from the window (`.rr-day`); after dark a warm shade (`.rr-dusk`), with the lamp's shade and its pool on the wall, the receiver's dial, the strobe on the platter's rim, the play lamp and the moon above it.
- **Adding a record:** `pnpm --filter @orkide/web records <slug> <file.html>`, then an entry at the top of `records.ts` (pick an `art` and its paint, or draw a new one in `RecordArt.astro` and `RecordSleeve.astro`). `records.test.ts` checks every record has a copy that loads nothing from another host, and that the newest comes first.

## The footer: the outdoors — `SiteFooter.astro`, `shared/components/footer`

- **Every page ends outside the front door** (BaseLayout): the sky is the theme's (`--o-sky`: the afternoon with the sun and clouds, or the night with stars and the moon), the house front (`House.astro`, 1000 × 600: the picture window onto the living room, the front door with the cat's flap and the doorbell, the porch lantern, a birdhouse whose bird hops when poked) stands on the lawn, cropped around its door on phones, with a street lamp beside it. On the home page the living room's front door leads out to it.
- **`#contact`** is the scene (a `section`): its words, and the message pad (`contact-form.tsx`, `client:visible`, so its island and Turnstile load only when the garden comes into view). The pad sets `data-call` on `.od-post`, which drives the mailbox (`Mailbox.astro`): the door open and a note sliding in while `dialling`, the flag up once `sent`. When the API can't be reached (the 500 page renders this footer too), the pad says the form is closed.
- **The pavement** (`.od-kerb`) carries the rest: X, LinkedIn and GitHub side by side as enamel badges (`Socials.astro`, icons named for assistive tech), the feeds, the files for agents, day or night (`ThemeSwitch`), the language (`LocaleSwitch`), the motion switch (`MotionSwitch`) and the copyright line.

**Night in both:** a multiply shade over the scene (`.rr-dusk`, warmer in the record room; `.od-dusk` over the whole footer), with the lamps, windows, stars and moon, the words, the keys, the links and the cards above it.
