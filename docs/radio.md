# The radio

```tree
The radio: a teak tabletop set in the masthead plays the site's own lofi station; off until the visitor switches it on, then on from page to page (apps/web/src/shared/radio/radio.ts)
├── 1. On the air → only when a track has a file; the first one is credited until a song is tuned → apps/web/src/shared/radio/playlist.ts#playlist
│     the masthead draws the set (apps/web/src/shared/components/SiteHeader.astro, apps/web/src/shared/radio/Radio.astro)
├── 2. The power key → apps/web/src/shared/radio/radio.ts
│   ├── Off → the audio made only now, tuned to a random song, played → apps/web/src/shared/radio/radio.ts#tune
│   ├── On → paused
│   └── The browser refuses the play → the set stays off, one click from on → apps/web/src/shared/radio/radio.ts#play
├── 3. The knob → the next song → apps/web/src/shared/radio/radio.ts#tune
│   └── A song ends → the next one follows, round and round
├── 4. While it plays → the pilot lamp, the dial and a tag with the song's credits → apps/web/src/shared/radio/radio.ts#sync
│   └── Never played here → the dial breathes; a hint tag on hover or focus, and once on a first visit by itself after 8 s for 6 s; both remembered in local storage (`ouzx-radio-played`, `ouzx-radio-hint`) → apps/web/src/shared/radio/radio.ts
├── 5. The next page → apps/web/src/shared/radio/radio.ts
│   ├── Changed in place → the masthead stays, so the music never stops ← see [[docs/router]]
│   └── A full page load → on, the song and how far in, saved for the tab → resumed there → apps/web/src/shared/radio/radio.ts#resume
│         a new visit starts off; without session storage the set is simply off
└── 6. The files → from R2 through the media route, which answers Range requests → apps/api/src/modules/media/media.service.ts#serveFile
      Safari plays audio only from a server that does; a test keeps every track on that route (apps/web/src/shared/radio/playlist.test.ts)
```

## On the air

The station is HoliznaCC0's "Winter Lofi" and "Spring at last", dedicated to the public domain and credited all the same. A track without a file in R2 stays in the list but is not played; with none, the masthead shows no radio.

## The files

A whole-file read stays a cacheable 200, so Workers Cache can serve byte ranges from it; only a request for a range gets a 206.
