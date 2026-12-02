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
├── 3. A door → a passage the visitor scrolls through, on a CSS view timeline: the door swings open onto the next room itself, held in its place behind it, and we pass through → apps/web/src/modules/home/rooms/Door.astro
│     the room lies under the passage's last screen, its scroll undone while the stage is held (apps/web/src/modules/home/rooms/door.css); without scroll-driven animations or without motion, a short band with the door standing open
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
└── 9. ① Budgets → the room at rest 2.2 kB, the shelves' keys 1 kB, the television 10.5 kB after first paint → apps/web/.size-limit.json
```

## The page

One render for the whole tour, cached under `posts`, `projects` and `site`: a write to any of them purges it ([[docs/request#The web Worker]]). The page asks for the 15 latest posts: three face out in the study, twelve spines in its rack, the rest in the tape library at `/blog`.

## The living room

The living room renders only the `hero` section of the site content. The television is a native scroll-snap list of stills, so it swipes without JavaScript; `room.ts` adds the keys, dragging and the lamps, and the aerial tunes the set to the test card for a while.

## The switches

The day/night switch picks afternoon (light, the default) or evening (dark); the motion key sets `html.calm`, which every moving part checks through `motionAllowed()` (`apps/web/src/shared/motion/motion.ts`). Both are kept in the visitor's browser: the page itself stays the same for everyone.
