# The house tour

```text
The house tour: the home page is one scroll through a house drawn flat, each room a part of the site (apps/web/src/pages/index.astro, ADR-036)
├── 1. the page → every post, every project and the site's words in one render, tagged posts, projects and site → apps/web/src/pages/index.astro
│     the words are the ones the admin edits (apps/web/src/modules/home/site.server.ts#loadSite)
├── 2. the living room → the hero's words and the television → apps/web/src/modules/home/Room.astro
│   ├── the set → a slider of programmes: the station, a tape per project, the latest posts → apps/web/src/modules/home/room/room.ts
│   │     its keys, the arrow keys, a swipe or a drag; while motion is allowed it moves on by itself
│   └── the live picture → after first paint, while motion is allowed → apps/web/src/modules/home/room/room-tv.ts#switchOn
│         drawn on a canvas from the station's JSON island (apps/web/src/shared/tv/station.ts#programmes, apps/web/src/shared/tv/tv.ts#mountTelevision)
├── 3. a door → a passage the visitor scrolls through, on a CSS view timeline → apps/web/src/modules/home/rooms/Door.astro
│     without scroll-driven animations or without motion, a short band with the door standing open
├── 4. the den → every project on a tape in a teak cabinet → apps/web/src/modules/home/rooms/ProjectsRoom.astro
│   ├── a shelf longer than the room → scrolls sideways; its keys page through it → apps/web/src/modules/home/rooms/sideways.ts
│   └── a tape → its project's page, played in the VCR → apps/web/src/modules/portfolio/vcr.ts
├── 5. the study → every post on a cassette → apps/web/src/modules/home/rooms/WritingRoom.astro
│   └── a cassette → the post's page ← see [[docs/publishing#read]]
├── 6. the record room → the unused designs, each a sandboxed copy on a record → apps/web/src/modules/home/rooms/RecordsRoom.astro
│     the records are listed in apps/web/src/modules/home/rooms/records.ts; the turntable's show in apps/web/src/modules/home/rooms/records/records-room.ts
├── 7. the garden → out of the front door: every page's footer → apps/web/src/shared/components/SiteFooter.astro
│   ├── the message pad ← see [[docs/contact]]
│   └── the switches → day or night, motion or calm
└── 8. a poke or a brush → lamps light, the pothos and the cat answer → apps/web/src/shared/set/poke.ts
      what moves when a pointer passes (apps/web/src/shared/set/near.ts); every room's script runs again on each page swapped in ← see [[docs/router]]
```

## the page

One render for the whole tour, cached under `posts`, `projects` and `site`: a write to any of them purges it ([[docs/request#the web Worker]]). The page asks for up to 50 posts, the API's largest page.

## the living room

The living room renders only the `hero` section of the site content. The television is a native scroll-snap list of stills, so it swipes without JavaScript; `room.ts` adds the keys, dragging and the lamps, and the aerial tunes the set to the test card for a while.

## the switches

The day/night switch picks afternoon (light, the default) or evening (dark); the motion key sets `html.calm`, which every moving part checks through `motionAllowed()` (`apps/web/src/shared/motion/motion.ts`). Both are kept in the visitor's browser: the page itself stays the same for everyone.
