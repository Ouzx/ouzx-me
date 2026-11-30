# Pages in place

```tree
Legend: ① must read
Pages in place: a click on a link of the site swaps the page's content inside a view transition, so the masthead and its radio never reload (apps/web/src/shared/router/router.ts, ADR-037)
├── 1. A click → apps/web/src/shared/router/router.ts
│   ├── A modifier key, a target, a download, another origin → the browser's own
│   ├── /api, /admin, /records, /_astro → a normal page load → apps/web/src/shared/router/router.ts#swappable
│   └── The same page → a fragment scrolls; without one, back to the top
├── 2. Fetch the page → apps/web/src/shared/router/router.ts#navigate
│   ├── Not HTML, an error, another language, no #main → a normal page load
│   └── ① Its styles kept aside → added as constructed style sheets, which the hashed CSP allows → apps/web/src/shared/router/router.ts#addStyles
├── 3. The swap → inside a view transition while motion is allowed → apps/web/src/shared/router/router.ts#navigate
│   ├── The old page's scripts clean up → apps/web/src/shared/router/page.ts#leavePage
│   ├── #main and the masthead's navigation replaced, the head's title and meta too → apps/web/src/shared/router/router.ts#swap
│   ├── Scrolled to the fragment, the place saved for that entry, or the top → apps/web/src/shared/router/router.ts#place
│   └── The page's scripts run again → apps/web/src/shared/router/page.ts#enterPage
│         each registers with onPage and returns its clean-up (apps/web/src/shared/router/page.ts#onPage)
├── 4. After → focus on #main, the new page's modules imported, a page view sent → apps/web/src/shared/router/router.ts#runScripts
│     apps/web/src/shared/analytics/beacon.ts#sendPageview
└── 5. Back and forward → popstate swaps the page in the other direction, its scroll restored
```

## Fetch the page

Astro's own client router does this too but doesn't support the hashed CSP. Here a page's CSS goes in through the CSSOM, which the CSP doesn't govern, and its scripts are imported from `/_astro`, which it allows. Anything the router can't swap is a normal page load, with the cross-document transition of `apps/web/src/shared/transitions/transition-script.ts`.

## The page's scripts run again

A script that runs at the top of its module would run only once. The scripts of a page's content register through `onPage` instead: each runs now and again for every page swapped in, and its clean-up runs before that page leaves. Scripts of the masthead and the footer, which stay, run once as plain modules.
