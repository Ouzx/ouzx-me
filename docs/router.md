# Pages in place

```tree
Legend: ① must read
Pages in place: a click on a link of the site swaps the page's content inside a view transition, so the masthead and its radio never reload (apps/web/src/shared/router/router.ts, ADR-037)
├── 1. A click → apps/web/src/shared/router/router.ts
│   ├── A modifier key, a target, a download, another origin → the browser's own
│   ├── /api, /admin, /records, /_astro → a normal page load → apps/web/src/shared/router/router.ts#swappable
│   └── The same page → a fragment scrolls; without one, back to the top
├── 2. Fetch the page → apps/web/src/shared/router/router.ts#navigate
│   ├── Asked ahead → a mouse resting on a link or a pointer pressing it starts the request; the click takes the same one (Astro's prefetch is off) → apps/web/src/shared/router/router.ts#fetchPage
│   │   ├── A press that becomes a pan or a swipe → `pointercancel` aborts its request and forgets it
│   │   └── Kept → 30 seconds at most, and out of the map once a page change takes it
│   ├── Not HTML, an error, another language, no #main → a normal page load
│   ├── ① Its styles kept aside → only the rules this document lacks, as written, added as one constructed style sheet, which the hashed CSP allows → apps/web/src/shared/router/router.ts#addStyles
│   │     a page's inlined CSS is mostly the house's own; adopting it whole restyled every element of the house (about a second on a phone)
│   │     rules are split from the source text and compared as text (a named @layer rule by rule), never re-serialized: the CSSOM writes a shorthand with var() that a longhand overrides as empty longhands (apps/web/src/shared/router/router.ts#rulesIn)
│   └── Styles only that page links to → fetched with it and added the same way, since a link would arrive after the page is shown → apps/web/src/shared/router/router.ts#linkedStyles
├── 3. The swap → inside a view transition while motion is allowed → apps/web/src/shared/router/router.ts#navigate
│   ├── The old page's scripts clean up → apps/web/src/shared/router/page.ts#leavePage
│   ├── #main and the masthead's navigation replaced, the head's title and meta too → apps/web/src/shared/router/router.ts#swap
│   ├── Scrolled to the fragment, the place saved for that entry, or the top → apps/web/src/shared/router/router.ts#place
│   └── The page's scripts run again → apps/web/src/shared/router/page.ts#enterPage
│         each registers with onPage and returns its clean-up (apps/web/src/shared/router/page.ts#onPage)
├── 4. After → focus on #main, a page view sent, then, once the transition has played, the modules new to this visit imported (their first setup would stall it) → apps/web/src/shared/router/router.ts#runScripts
│     apps/web/src/shared/analytics/beacon.ts#sendPageview
└── 5. Back and forward → popstate swaps the page in the other direction, its scroll restored
```

## Fetch the page

Astro's own client router does this too but doesn't support the hashed CSP. Here a page's CSS goes in through the CSSOM, which the CSP doesn't govern, and its scripts are imported from `/_astro`, which it allows. The new page's style text is split into its top-level rules as written (a rule inside a named `@layer` block is one rule, kept in its layer) and compared as text with the rules of the document's own style elements and of what earlier changes added; only the missing rules are adopted, after everything else. The text is never read back from the CSSOM: `cssText` writes a shorthand holding a `var()` that a longhand of the same rule then overrides as empty longhands (`view-timeline: var(--x) block` beside `view-timeline-inset`, `font: var(--x)` beside `font-style`), so a copy made from it loses those declarations. A page asked for ahead is kept for 30 seconds at most; stale entries go at the next lookup, and a page change takes its entry out of the map, so no page is held after use. On a touch screen a press on a tape that turns into a swipe along a shelf fires `pointercancel`, which aborts that request. Anything the router can't swap is a normal page load, with the cross-document transition of `apps/web/src/shared/transitions/transition-script.ts`.

## The page's scripts run again

A script that runs at the top of its module would run only once. The scripts of a page's content register through `onPage` instead: each runs now and again for every page swapped in, and its clean-up runs before that page leaves. Scripts of the masthead and the footer, which stay, run once as plain modules.
