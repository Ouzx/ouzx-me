# The house tour

```tree
Legend: ① must read
The house tour: the home page is one scroll through a house drawn flat, each room a part of the site (apps/web/src/pages/index.astro, ADR-036)
├── 1. The page → the latest posts, every project and the site's words in one render, tagged posts, projects and site → apps/web/src/pages/index.astro
│     the words are the ones the admin edits (apps/web/src/modules/home/site.server.ts#loadSite)
├── 2. The living room → the hero's words and the television → apps/web/src/modules/home/Room.astro
│   ├── The set → a slider of programmes: the station, a tape per project, the latest posts → apps/web/src/modules/home/room/room.ts
│   │     its keys, the arrow keys, a swipe or a drag; while motion is allowed it moves on by itself
│   └── The live picture → after first paint, while motion is allowed → apps/web/src/modules/home/room/room-tv.ts#switchOn
│         drawn on a canvas from the station's JSON island (apps/web/src/shared/tv/station.ts#programmes, apps/web/src/shared/tv/tv.ts#mountTelevision)
├── 3. ① A door → a mask over the room behind it: both stay on screen while the door swings open on a CSS view timeline and we pass through; the room never moves, then stays a while before the page scrolls on → apps/web/src/modules/home/rooms/Door.astro
│     the room is the door's slot, held by `position: sticky` and a spacer after it, never by an animation (apps/web/src/modules/home/rooms/door.css); without scroll-driven animations or without motion, a short band with the door standing open
│     what CSS cannot do alone: keyboard focus kept in view past the holds, a turned phone kept in its room (apps/web/src/modules/home/rooms/door.ts)
├── 4. The den → every project on a tape in a teak cabinet → apps/web/src/modules/home/rooms/ProjectsRoom.astro
│   ├── A shelf longer than the room → scrolls sideways; its keys page through it → apps/web/src/modules/home/rooms/sideways.ts
│   └── A tape → its project's page, played in the VCR ← see [[docs/vcr]]
├── 5. The study → the latest posts on cassette, each kind of post a tape of its own make → apps/web/src/modules/home/rooms/WritingRoom.astro
│   ├── A cassette → the post's page ← see [[docs/publishing#Read]]
│   ├── Its look → the kind's shell and stripe, its name on the strip; another kind or none, a tape picked from the post's id → apps/web/src/shared/set/cassette-look.ts#cassetteLook
│   ├── Every post → the tape library, the key under the room's words ← see [[docs/publishing#The tape library]]
│   └── The now note → what the owner is building, reading and listening to, pinned on the wall, edited in the admin ← see [[docs/flows/site-content]]
├── 6. The record room → designs the owner liked and later replaced with better ones, from any project, each a sandboxed copy on a record → apps/web/src/modules/home/rooms/RecordsRoom.astro
│     the records are listed in apps/web/src/modules/home/rooms/records.ts (Edge to Pixel first, on the turntable when the room loads, then newest first); the turntable's show in apps/web/src/modules/home/rooms/records/records-room.ts
│   └── A new record → imported as a copy that cannot call out ← see [[docs/flows/brand-assets#The record room's records]]
├── 7. The garden → out of the front door: every page's footer → apps/web/src/shared/components/SiteFooter.astro
│   ├── The message pad ← see [[docs/contact]]
│   └── The switches → day or night, motion or calm
├── 8. A poke or a brush → lamps light, the pothos and the cat answer → apps/web/src/shared/set/poke.ts
│     what moves when a pointer passes (apps/web/src/shared/set/near.ts); every room's script runs again on each page swapped in ← see [[docs/router]]
└── 9. ① Budgets → the room at rest 2.2 kB, the shelves' keys 1 kB, the doors' script 1.1 kB, the television 10.5 kB after first paint → apps/web/.size-limit.json
```

## The page

One render for the whole tour, cached under `posts`, `projects` and `site`: a write to any of them purges it ([[docs/request#The web Worker]]). The page asks for the 15 latest posts: three face out in the study, twelve spines in its rack, the rest in the tape library at `/blog`.

## The living room

The living room renders only the `hero` section of the site content. The television is a native scroll-snap list of stills, so it swipes without JavaScript, and nothing on it or around it is a link; `room.ts` adds the keys, dragging and the lamps, and the aerial tunes the set to the test card for a while.

## A door

A door holds the room behind it, its slot. In the passage the door's stage and the room both stick under the masthead, the stage over the room, for as long as a spacer after the room lasts: `--door-pass` while the door opens and we walk through it, then `--door-dwell` more, with the room all there and still, so the reader lands in it before the page scrolls on. Only the door moves, on its own view timeline; the room is placed by `sticky`, in the same step as the scroll in every engine, so it cannot drift or shake under the door, which a scroll-driven `translate` undoing the scroll could. The front door holds the garden, the page's footer, the same way: it lies under the passage from its top and sticks while `.od-after` (after the footer, shown only on the home page) lasts. A sticky box is scrolled to wherever it is stuck, so the rooms' addresses (`#projects`, `#writing`, `#records`) are on the box that holds each room in its door, which never moves itself, and land past the door, halfway through the dwell; `#contact` lands past the front door the same way from above it; it is inside the garden, itself the sticky box, so from inside the front door's passage it lands at the page's end, at the message pad. Keyboard focus inside a room puts its stage away, and so does focus in the garden, behind the front door (`door.ts` marks the door, since the garden comes after `#main`). A small script, `door.ts`, does what the CSS cannot: an element that takes focus inside a held room or the garden and is left off the screen by the browser's own focus scroll (the room does not follow the scroll while held) is brought into view by scrolling to where it shows, the hold worked out, the room never moved; turning a phone keeps the reader in the room they were in, at the same point of its passage or past it, since the passages are measured in svh and lvh and the browser's scroll anchoring finds nothing to hold on to in a held room. Find-in-page and `scrollIntoView({ block: "nearest" })` can still land a match under a door's wall during its passage: the price of the mask. At rest the door is a band standing open, a scene of its own between the rooms, and the room follows it.

## The switches

The day/night switch picks afternoon (light, the default) or evening (dark); the motion key sets `html.calm`, which every moving part checks through `motionAllowed()` (`apps/web/src/shared/motion/motion.ts`). Both are kept in the visitor's browser: the page itself stays the same for everyone.
