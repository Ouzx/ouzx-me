# Off the air

```tree
Off the air: a page that isn't there or a page that failed shows the station's test card on a little set in the darkened room, with the ways back into the house as keys (apps/web/src/modules/offair/OffAir.astro)
├── 1. Not found → a missing document, or an address no page answers → apps/web/src/pages/404.astro
│   ├── From a page → its data call found nothing, so it rewrites to the 404 → apps/web/src/shared/lib/not-found.ts#notFound
│   │     the rewrite passes through the middleware again, so its target is localized
│   └── The keys → the house first, then the den and the study
├── 2. Failed → the page threw on the server → apps/web/src/pages/500.astro
│   └── The keys → try the house again, then the garden's message pad ← see [[docs/contact]]
├── 3. Rendered alone → nothing on these pages reads the API or the content, so the 500 renders while they are broken
│   ├── Their language → errors can come before the middleware ran, so the page falls back to English
│   ├── The garden → the footer asks for the flags and shows a note in the pad's place when that fails ← see [[docs/flows/feature-flags]]
│   └── Out of search → `noindex`, their status 404 or 500 → apps/web/src/shared/seo/Seo.astro
├── 4. The card → colour bars, a grey scale and gratings, the station mark and a clock, drawn in SVG → apps/web/src/shared/set/TestCard.astro
│   └── The clock → local time once the card is on screen, ticking while motion is allowed
└── 5. Reached by a click → the router loads it as a full page, with the cross-document transition ← see [[docs/router]]
```

Whole files, for a change outside the symbols the nodes name:

- `apps/web/src/modules/offair/offair.css`

## Rendered alone

The off-air pages call no `cachePage`. The test card is also the living room's: the aerial tunes the television to it for a while ([[docs/house]]).
