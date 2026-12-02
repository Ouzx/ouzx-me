# Analysis log

```tree
Analysis log: accessibility and performance runs on request, newest first, each with its code state, results, findings and what waits for the owner
├── How to run
│   ├── Accessibility → `pnpm test:a11y`: axe at four widths, in the light and the dark scheme → apps/web/e2e/accessibility.test.ts
│   └── Performance → `pnpm lighthouse`: Lighthouse CI against the local build → apps/web/lighthouserc.json
├── 2026-12-02 · The doors after review: focus past the holds, a turned phone, a hidden room's motion
├── 2026-12-02 · The doors as masks: the room held still, page changes and a door scroll
├── 2026-12-02 · Page changes once the doors open onto the rooms, without content-visibility
├── 2026-12-02 · Lighthouse before shipping wt/house
├── 2026-12-02 · Page changes from the house on a slowed phone, after the audit's fixes
├── 2026-12-02 · On the owner's phone
├── 2026-10-18 · Spec-font preloads scoped to the blog listings
├── 2026-10-18 · After the two fixes from the entry below
├── 2026-10-18 · After the security and performance review (725c8ab)
├── 2026-10-18 · After the fixes (and the new home sections)
├── 2026-10-18 · The Instrument redesign (ADR-031)
└── 2026-10-17 · Baseline when analysis moved out of CI (78dfa19)
```

Accessibility and performance are analysed on request, not enforced (rule 18 of the workspace `CLAUDE.md`, ADR-028). Each run gets an entry here, newest first: date, code state, how it was run, results, findings, and what is waiting for the owner. Fixes are proposed in the entry and only made once the owner agrees; fixes that change what visitors see are approved one by one.

How to run (after `pnpm build` and `pnpm e2e:prepare`):

- `pnpm test:a11y`: axe (WCAG 2.2 AA + best practices) and a horizontal-scroll check on the public pages at 375/768/1440/2560 px, light and dark scheme.
- `pnpm lighthouse`: Lighthouse CI, default mobile profile, 3 runs per URL against `scripts/preview-stack.ts`; `apps/web/lighthouserc.json` holds the reference thresholds (ADR-024).

Blind spot of both: they run in headless Chromium and never move the pointer, so tilt, typing and other motion is measured only as it starts. Check frame rates in headless Firefox too (software compositing, like many Linux browsers).

## 2026-12-02 · The doors after review: focus past the holds, a turned phone, a hidden room's motion

- **Asked by:** the owner's coordinator, after a fresh review of the doors as masks (the entry below).
- **Code:** `wt/doors` with the review's fixes (`door.ts`, `door.css`, `names.ts`), local `pnpm build` preview with the same content; the page changes and the door scroll against `wt/house` cfca152, alternated. Scripts and results in the workspace's `worktrees/.prototypes/doors-max-2026-12-02/` (`focus.cjs`, `rotate.cjs`, `back.cjs`, `back2.cjs`, `doorperf.cjs`; results under `jiggle/`, `perf/door-scroll/` and `perf-hover/`).
- **Keyboard focus** (`focus.cjs`): Tab through the whole house and back with Shift+Tab at 1440 × 900, 768 × 1024, 1280 × 640 and 390 × 844: 401 stops a size in the rooms and the garden, none off the screen or under a door's stage. Before: the garden's porch light under the front door's stage at every size, two of the study's bays and the record room's keys below the fold at 390 × 844, two of the study's buttons at 1280 × 640. A study link focused by script from the page's top lands on screen at every size (before, the page did not scroll). Left: the radio's paper tag still hangs over the den's shelf keys just under the masthead, and the garden's bird over the birdhouse's link; neither is the doors'.
- **A turned phone** (`rotate.cjs`, 390 × 844 to 844 × 390 and back): landed on each room, the reader stays in its dwell (`#writing`: the heading 153 → 121 in the landscape layout → 153; before, −1319); partway down the study they stay where they were (its first bay 476 → 353 → 475).
- **Back into a room after a page change** (`back.cjs`, a post's page to `/#writing`, in place): the study lands in its dwell, its heading on screen at 390 × 844 and 1440 × 900. On a phone the post's cassette is below the fold there: the router used to bring it into view with `scrollIntoView({ block: "nearest" })`, which, the room being held, overshot the dwell (the study's heading ended at −369); now, when the cassette is still off the screen after that scroll (its room held), the page goes back to the dwell and the house scrolls the cassette into view (`house:reveal`) from the second arrival of a visit on, once the doors' script is loaded (the cassette at 759 px); on the first, the study stays in its dwell. Where no door holds the room (reduced motion, Firefox without scroll-driven animations; `back2.cjs`), the router's own scroll stays: the cassette on screen at both arrivals (768 px).
- **A hidden room's motion held** (tried, not kept): a mark at 30 % of each passage, an IntersectionObserver setting `data-covered` on the room until it was passed and `animation-play-state: paused` under it, against the same build with the marks hidden, three runs each, alternated. The finger drag through the first two doors (412 × 839, 6× CPU) got slower: long-animation-frame blocking 292 → 335 ms and 307 → 366 ms, the style and layout in them 41 → 60 and 53 → 92 ms, the longest frame 117 → 133–150 ms. Restyling a whole room each time its state flips costs more than its animations do. Page changes moved both ways, home → project after a post 720 → 953 ms.
- **The room held still, again**: the heading at 48 steps of each passage and dwell, four doors, four sizes, no movement past the stick line in Chrome 153 and in Firefox 155 with scroll-driven animations (16 of 16 each), every link landing in place; Chrome's compositor frames at 0 px for all four doors at 1440 × 900 (106 to 112 frames each) and under a finger at 6× CPU; a real Firefox window, 0 px in all 99 frames that show the room (no reversal, no jump).
- **Page changes** (`flows-hover.cjs`: the pointer resting on each link first, 412 × 839, 6× CPU, click to transition ready, median of 3, alternated with `wt/house` cfca152). They ran before the tracker's reads moved into a frame (below); it reads 200 ms after a scroll settles, more than a second before each click.

| Flow | `wt/house` cfca152 | `wt/doors` |
| --- | --- | --- |
| home → project | 753 ms | 766 ms |
| project → home | 1041 ms | 970 ms |
| home → post | 755 ms | 829 ms |
| post → post | 241 ms | 259 ms |
| post → home (brand) | 1103 ms | 1021 ms |
| home → project, again | 782 ms | 764 ms |

- **A door scroll** (`doorperf.cjs`: a finger dragging the 412 × 839 phone through the first two doors at 6× CPU, median of 5, alternated): long-animation-frame blocking 298 → 296 ms and 291 → 425 ms, frames over 50 ms 15 → 13 and 16 → 17, the median frame 33.3 ms in both. The second door's extra is the masks' own, there before `door.ts` (235 → 396 ms in the entry below). `door.ts` alone, the same build with its module served empty and without, alternated: 316 → 294 ms and 263 → 324 ms, frames over 50 ms 13 → 13 and 15 → 15, within the noise. Its tracker first read the layout from a timer once a scroll had settled, forcing a style and layout of the whole house after each swipe (the first door 278 → 544 ms, median of 3); it now reads in the next frame, which lays the page out anyway.

## 2026-12-02 · The doors as masks: the room held still, page changes and a door scroll

- **Asked by:** the owner, with the doors' rework (ADR-036, update of 2026-12-02): the room behind a door must not move while the door opens, at any width, without page changes or scrolling getting much slower (home → project about 1.19 s and project → home about 1.16 s at 6× CPU in the entry below).
- **Code:** `wt/house` at cfca152 against `wt/doors` at 5a52c39, local `pnpm build` previews with the same content (the production snapshot and both content rounds), taken in turn on the same ports with nothing else running. Scripts, strips and summaries in the workspace's `worktrees/.prototypes/doors-max-2026-12-02/` (`strips/final/` per width, scheme, motion and browser; `hold/`, `jiggle/`, `perf/`, `perf-hover/`).
- **The room holds still, as laid out** (`hold.cjs`): the room's heading (`getBoundingClientRect`) at 48 scroll steps from the line where its passage starts to the end of the dwell, for each of the four doors at 375, 768, 1440 and 2560 px: one value at every step past the line (a spread of 0 px) in Chrome 153, and the same in Firefox 155 with scroll-driven animations switched on (`layout.css.scroll-driven-animations.enabled`); at the line itself the room's sub-pixel offset moves it less than half a pixel. A link to each room lands with its heading where it rests, from the top of the page and from inside its passage; `#contact` from inside the front door's own passage lands at the page's end.
- **And as drawn**, a patch inside the doorway matched against the room at rest in every frame the browser composites while the page scrolls:
  - Chrome (`jiggle.cjs`, the screencast of every compositor frame with its scroll offset): 0 px off in every frame from 42 % of each passage to the end of its dwell, for all four doors at 1440 × 900 with the wheel (106 to 112 frames a door), with the main thread blocked 120 ms in every 200 ms (128 frames), and with a finger dragging a 375 px phone at 6× CPU (the first door and the front door, 298 and 286 frames). The baseline held too in headless Chrome (within 1 px): the shake does not show there.
  - Firefox 155 in a real window (`ffx11.sh`: Xvfb, never on the desktop, the display recorded by ffmpeg; scroll-driven animations on; 960 × 600; the wheel through the first door), three runs each, taken in turn: the baseline's room sat a wheel step (27 px) off its place while the page scrolled and jumped back and forth by whole steps, up to 60 px (5 and 7 reversals in two of the runs): the shake the owner saw. The new room was at its place in every frame of every run (90, 92 and 106 frames). Firefox's own headless video paints this layout flat teal during async scrolling while its screenshots are right: an artefact of that capture, not what a window shows.
- **Page changes** (the audit's `flows.cjs` in `throttled` mode, 412 × 839, 6× CPU, traced; click to transition ready, median of 3). As the audit runs it, the router's hover prefetch is warm only where the pointer happens to rest on the link after the scroll, which the new layout changes for two flows; a second run rests the pointer on each link first (`flows-hover.cjs`), so both builds start warm:

| Flow | `wt/house` cfca152 | `wt/doors` 5a52c39 | pointer resting first: `wt/house` | `wt/doors` |
| --- | --- | --- | --- | --- |
| home → project | 950 ms | 996 ms | 798 ms | 716 ms |
| project → home | 995 ms | 1056 ms | 891 ms | 817 ms |
| home → post | 757 ms | 961 ms (cold prefetch) | 779 ms | 711 ms |
| post → post | 273 ms | 344 ms (cold prefetch) | 256 ms | 233 ms |
| post → home (brand) | 946 ms | 943 ms | 930 ms | 1012 ms |
| home → project, again | 841 ms | 862 ms | 609 ms | 721 ms |

- **The swap itself** (the router's update callback, the first run): leaving or entering the house takes 20 to 50 ms more at 6× CPU (home → project 344 → 392 ms, project → home 554 → 604 ms), the post pages the same or less (post → post 127 → 112 ms, post → home 698 → 688 ms); with the pointer resting first the update moved both ways (370 → 375, 625 → 548, 251 → 318 ms). Run to run, the same flow and build moves by up to about 240 ms.
- **A door scroll** (`doorperf.cjs`: a finger dragging the 412 × 839 phone through the first two doors at 6× CPU, about 12 s each; the main thread's frames, median of 3): frame intervals unchanged (median 33.3 ms, longest 117 ms; 150 ms through the second door), frames over 50 ms 12 → 14 and 13 → 16, long-animation-frame blocking 239 → 334 ms and 235 → 396 ms over the whole drag. What the reader sees no longer depends on the main thread: the room is held by `sticky`, in the same step as the scroll.
- **Left, recorded only:** the hover prefetch fires 80 ms after a pointer rests on a link, and a press that follows sooner fetches the page once more after the change (the second fetch of `post → post` above); not changed here. WebKit could not be run here (no Playwright WebKit); Safari 26 has scroll-driven animations and `sticky`, so it takes the passage as Chrome does.

## 2026-12-02 · Page changes once the doors open onto the rooms, without content-visibility

- **Asked by:** the owner, with the redesign of the doors: removing `content-visibility` (it made the rooms' estimated heights move the page under the reader) should not leave page changes slower than `main`.
- **How:** the audit's `flows.cjs` in `throttled` mode (412 × 839, 6× CPU, traced), three runs per build, local `pnpm build` previews with the same content: `main` (6f71f7f) in a temporary worktree, the previous head of `wt/house` (39d3d8f, with `content-visibility`) and `wt/house` at d46c95e. Scripts and summaries in `worktrees/.prototypes/house-max-2026-12-02/` (`flows.cjs`, `perf/`).

| Flow (click to transition ready, median of 3) | `main` | `wt/house` 39d3d8f | `wt/house` d46c95e |
| --- | --- | --- | --- |
| home → project | 1258 ms | 846 ms | 1190 ms |
| project → home | 899 ms | 731 ms | 1160 ms |
| home → post | 1140 ms | 634 ms | 875 ms |
| post → post | 336 ms | 215 ms | 290 ms |
| post → home (brand) | 1018 ms | 470 ms | 1042 ms |
| home → project, again | 1064 ms | 687 ms | 918 ms |

- **Found and fixed on the way:** the front door reached the garden through `#main:has(> .door:last-child) + .od`; a `:has()` on `#main` made Chrome restyle the whole house (about 3,500 elements) in each layout pass of a change into it, so the update took 660–1000 ms (6× CPU, traced) against 595 ms before the doors' redesign. `#main[data-front-door]` (set by the home page) replaced it: 489 ms, against `main`'s 420 ms (style 190 against 148 ms, layout 267 against 245 ms). And the router's rule-level CSS copy, which lost declarations, now copies rules as written (e2d5e9a).
- **Where it stands:** without `content-visibility` every change into the house styles and lays out all of it again, so the previous head's gains on those flows are gone (post → home 470 → 1042 ms). Against `main` the house is faster or level everywhere but project → home, about 260 ms slower: after the update the house's scripts leave it dirty and the record room's bin (it overflows on phones since the fifth record) scrolls into its snap, which forces one more full style and layout (65–110 ms) before the first frame. No scroll-safe change found for that one.

## 2026-12-02 · Lighthouse before shipping wt/house

- **Asked by:** the owner, before shipping.
- **Code:** `main` 6f71f7f against `wt/house` 39d3d8f.
- **How:** `pnpm lighthouse` in throwaway detached worktrees, production build, e2e fixture data, Lighthouse CI's default mobile profile (throttled), 3 runs per URL; axe not run.

| URL | Performance (3 runs) | Accessibility | Best practices | SEO | Best run (`wt/house`) |
| --- | --- | --- | --- | --- | --- |
| `/` | 0.89, 0.85, 0.86 → 0.87 ×3 | 1 → 0.96 | 1 → 1 | 0.92 → 0.92 | FCP 2.7 s, LCP 3.3 s, TBT 80 ms, CLS 0.001 |
| `/blog/edge-first-architecture` | 0.92 ×3 → 0.92 ×3 | 1 → 1 | 1 → 1 | 0.92 → 0.92 | FCP 2.3 s, LCP 2.9 s, TBT 0 ms, CLS 0.001 |

- **Findings:**
  1. Accessibility falls on the record room's spines: `target-size` on `input#rr-playback` and `input#rr-instrument` (`.rr-pick`), 20 × 105 px with too little clear space between them. The fifth record (Instrument) put two spines side by side; on `main` the one spine has room around it. The owner approved a fix that keeps the look: the spines now stand 5 px apart (`.rr-rec:not([data-face])`, `records.css`), so a 24 px circle centred on one meets neither its neighbour nor its neighbour's circle. axe's `target-size` passes on `/` at 375, 768, 1440 and 2560 px, day and night; before, it failed on both spines from 375 to 1440 px (`wt/house` at 5bcc46b, local build). Before and after, side by side, in the workspace's `worktrees/.prototypes/house-max-2026-12-02/rooms/` (`spines-before-after`).
  2. Performance holds: main-thread work 9.6 s → 6.5 s, script evaluation 2.2 s → 2.0 s, LCP `h1#room-title` 3.1–3.6 s → 3.3 s, 4,258 elements against 4,147.
  3. The post page is unchanged; its CLS went 0.021 → 0.001.
  4. Not scored: `label-content-name-mismatch` on `a.st-bay-link`, on both sides. SEO 0.92 is the `robots-txt` audit rejecting the deliberate Content-Signal directive.

## 2026-12-02 · Page changes from the house on a slowed phone, after the audit's fixes

- **Asked by:** the owner, after a ~1 s freeze on page changes in Chrome on Android. The audit (its traces and scripts in `worktrees/.prototypes/audit-2026-12-02/`) found the house restyled whole three times per change: about 8,800 nodes, 276 KB of inlined CSS and 318 never-ending animations, plus each page's whole stylesheet adopted again.
- **Fixes (wt/house):** every room, door and the garden is `content-visibility: auto`; the router adopts only the CSS rules the document lacks; the router asks for a page on a mouse resting on its link or a pointer pressing it, and the click reuses it (Astro's prefetch off); the passage's stage is hidden once passed; a page's new modules load after the transition has played.
- **How:** the audit's `flows.cjs` in `throttled` mode (412 × 839, 6× CPU), the same way for both columns: `pnpm build` previews on localhost with the same content, ouzx-me `main` (6f71f7f) in a temporary worktree against `wt/house` at cea53a0, two runs each. An earlier version of this entry compared production with the local build; that was not like for like.

| Flow (click to transition ready) | `main`, local build | `wt/house`, local build |
| --- | --- | --- |
| home → project | 1687, 2149 ms | 1130, 1305 ms |
| project → home | 1543, 1444 ms | 781, 698 ms |
| home → post | 1653, 1789 ms | 804, 628 ms |
| post → post | 498, 602 ms | 286, 327 ms |
| post → home (brand) | 1977, 1785 ms | 490, 608 ms |
| home → project, again | 1472, 1657 ms | 744, 768 ms |

- **Longest frame gap** from click to the end of the transition: 1150–1933 ms on `main`, 300–1100 ms on `wt/house`.
- **Cold project → home** (a visit that starts on a project page, so the house's modules load for the first time): the transition finished at 2071, 2395 and 2440 ms with the modules loading during it, 1955, 1789 and 1829 ms once they wait for it to end (f365c60).

- **Left, recorded only:**
  - The transition's own restyle at `startViewTransition` still costs a 600–1000 ms frame on the slowed phone from or to the house.
  - Project → home lays out the whole house in the router's update (`place()` scrolling to `#projects`).
  - The first time the den comes into view, Chrome styles and lays it out in one go: 160–220 ms on the phone. A closer `contain-intrinsic-size` would not spread that work, and rendering the next room ahead when idle has no simple, reliable hook for `content-visibility: auto`; not tried.

## 2026-12-02 · On the owner's phone

```tree
On the owner's phone: Realme C55, Chrome 158, production against the wt/house build, click to transition ready
├── home → project → 1433 ms before, 851 ms after
├── home → post → 1129 ms before, 552 ms after
├── project → home → 754 ms before, 634 ms after
└── post → post → 243 ms before, 187 ms after
```

Measured by the coordinator; summaries in `worktrees/.prototypes/audit-2026-12-02/summaries/phone-{before,after}/`. The deck's counter runs on the phone: the reported "stuck at 0:02" was the transition freeze.

## 2026-10-18 · Spec-font preloads scoped to the blog listings

- **Code:** as the entry below, except that Saira and Martian Mono are preloaded only on the blog listings (index, tag, category: `PostIndex.astro` passes `preloadSpecFonts` to `BaseLayout`). Every other page is back to two preloads.
- **axe (`pnpm test:a11y`):** 72 of 72 passing.
- **Lighthouse (`pnpm lighthouse`), all reference thresholds met:**

| URL | Performance (3 runs) | Accessibility | Best practices | SEO | Best run |
| --- | --- | --- | --- | --- | --- |
| `/en` | 0.94, 0.94, 0.94 | 1 | 1 | 0.92 | FCP 2.1 s, LCP 2.7 s, TBT 0 ms, CLS 0 |
| `/en/blog` | 0.98, 0.98, 0.97 | 1 | 1 | 0.92 | FCP 1.3 s, LCP 2.4 s, TBT 0 ms, CLS 0 |
| `/en/blog/edge-first-architecture` | 0.97, 0.95, 0.95 | 1 | 1 | 0.92 | FCP 2.0 s, LCP 2.3 s, TBT 0 ms, CLS 0.006 |

- **Findings:** the blog listings keep CLS 0 and FCP 1.3 s with no LCP cost; the home page and posts match the review run (no LCP trade-off, FCP about 2.1 s as before).
- **Waiting for the owner:** nothing.

## 2026-10-18 · After the two fixes from the entry below

- **Code:** same as the entry below, plus the two fixes the owner approved (neither changes what visitors see):
  1. `e2e/accessibility.test.ts` also waits for `client:only` islands to render before axe scans.
  2. `BaseLayout.astro` preloads the Latin normal cut of Saira and Martian Mono too (four preloads, up from two). Cause found: the size-adjusted fallbacks Astro generates use `local("Arial")` and `local("Courier New")`, which Linux and Android do not have, so text there rendered in an unadjusted fallback and jumped when those two families arrived (Lighthouse: "Web font loaded", three files).
- **axe (`pnpm test:a11y`):** 72 of 72 passing.
- **Lighthouse (`pnpm lighthouse`), all reference thresholds met:**

| URL | Performance (3 runs) | Accessibility | Best practices | SEO | Best run |
| --- | --- | --- | --- | --- | --- |
| `/en` | 0.95, 0.95, 0.95 | 1 | 1 | 0.92 | FCP 1.3 s, LCP 2.9 s, TBT 0 ms, CLS 0 |
| `/en/blog` | 0.98, 0.98, 0.98 | 1 | 1 | 0.92 | FCP 1.3 s, LCP 2.4 s, TBT 0 ms, CLS 0 |
| `/en/blog/edge-first-architecture` | 0.97, 0.97, 0.97 | 1 | 1 | 0.92 | FCP 1.3 s, LCP 2.6 s, TBT 0 ms, CLS 0 |

- **Findings:** CLS is 0 on all three pages, and FCP fell from about 2.1 s to 1.3 s (back to the pre-redesign baseline); the likely reason is that labels in these two families no longer wait on a late font. The trade-off: LCP rose by about 0.2 s on `/en` (2.7 → 2.9 s) and on the blog post (2.4 → 2.6 s), probably because the two extra preloads compete with the hero's Doto. Performance scores still rose on every page.
- **Waiting for the owner:** the owner declined the LCP trade-off; the preloads are now scoped to the blog listings (entry above).

## 2026-10-18 · After the security and performance review

- **Code:** `main` at 725c8ab plus the uncommitted review fixes (media purges on delete and edit, visitor IP on SSR calls that take a slug or cursor). None of them change what pages render.
- **axe (`pnpm test:a11y`):** 68 of 72 passing. All four failures are the admin sign-in page (375 px dark, 768 px light, 1440 px both), with `landmark-one-main` and `page-has-heading-one` on `html`. The other four runs of that page passed.
- **Lighthouse (`pnpm lighthouse`), all reference thresholds met:**

| URL | Performance (3 runs) | Accessibility | Best practices | SEO | Best run |
| --- | --- | --- | --- | --- | --- |
| `/en` | 0.94, 0.94, 0.94 | 1 | 1 | 0.92 | FCP 2.1 s, LCP 2.7 s, TBT 0 ms, CLS 0 |
| `/en/blog` | 0.95, 0.95, 0.95 | 1 | 1 | 0.92 | FCP 2.1 s, LCP 2.4 s, TBT 0 ms, CLS 0.041 |
| `/en/blog/edge-first-architecture` | 0.96, 0.96, 0.96 | 1 | 1 | 0.92 | FCP 2.1 s, LCP 2.4 s, TBT 0 ms, CLS 0.01 |

- **Findings:**
  1. Admin sign-in (axe): a timing race in the test, not a page change. The sign-in form is a `client:only` island, so the server sends no `<main>` or `<h1>`. The test waits only for `client='load'` islands, so axe sometimes scans before React renders. Possible fix (no visible change): also wait for `astro-island[client='only']` to render children. Alternatively, server-render the page's `<main>` and `<h1>` around the island; that also covers visitors whose JavaScript fails.
  2. `/en/blog` CLS rose from 0.019 to 0.041, all from `ol.o-entries > li.o-entry > dl.o-spec` (the first entry's spec list). It is under the 0.1 "good" line. The cause is not measured yet; a web-font swap in that list is the likely suspect.
  3. Unchanged: FCP about 2.1 s (the larger inlined document, see the entries below); SEO 0.92 is the deliberate `Content-Signal` directive in `robots.txt`.
- **Waiting for the owner:** nothing; the owner then approved both fixes (entry above).

## 2026-10-18 · After the fixes

- **Code:** `feat/redesign` (uncommitted), with the home page's two new sections (`inside`, `derive`) and the fixes approved from the entry below.
- **Fixes applied:** the language switch's links get 26 × 28 px hit areas (`o-hit`, no visible change); blocks below the fold rise in by moving only, without fading; only the Latin normal cut of the body and display fonts is preloaded (two files instead of the six that `preload` pulled in, which competed with the document). The new install commands wrap instead of scrolling sideways (axe `scrollable-region-focusable`).
- **axe (`pnpm test:a11y`):** 72 of 72 passing.
- **Lighthouse (`pnpm lighthouse`), all reference thresholds met:**

| URL | Performance (3 runs) | Accessibility | Best practices | SEO | Best run |
| --- | --- | --- | --- | --- | --- |
| `/en` | 0.94, 0.94, 0.94 | 1 | 1 | 0.92 | FCP 2.2 s, LCP 2.7 s, TBT 0 ms, CLS 0 |
| `/en/blog` | 0.97, 0.96, 0.95 | 1 | 1 | 0.92 | FCP 2.0 s, LCP 2.3 s, TBT 0 ms, CLS 0.019 |
| `/en/blog/edge-first-architecture` | 0.95, 0.95, 0.96 | 1 | 1 | 0.92 | FCP 2.1 s, LCP 2.4 s, TBT 0 ms, CLS 0.01 |

- **Findings:** FCP is still about 2.1 s against 1.3 s before the redesign; the inlined document is larger (about 31 kB compressed with twenty `@font-face` rules). Not over any threshold.
- **Waiting for the owner:** nothing.

## 2026-10-18 · The Instrument redesign

- **Code:** branch `feat/redesign` (uncommitted, on top of 1740260), production build served by the local stack in a scratch clone, e2e seed data.
- **axe (`pnpm test:a11y`):** 8 of 72 passing. Every failure is the same node: `target-size` (WCAG 2.2, 2.5.8) on the language switch in the header, whose two link halves are 22 × 20 px, under the 24 px minimum. No other rule fails, and no page scrolls sideways at any width.
- **Lighthouse (`pnpm lighthouse`):**

| URL | Performance (3 runs) | Accessibility | Best practices | SEO | Best run |
| --- | --- | --- | --- | --- | --- |
| `/en` | 0.90, 0.90, 0.90 | 0.93 | 1 | 0.92 | FCP 2.2 s, LCP 3.3 s, TBT 0 ms, CLS 0 |
| `/en/blog` | 0.94, 0.93, 0.93 | 0.96 | 1 | 0.92 | FCP 2.1 s, LCP 2.7 s, TBT 0 ms, CLS 0.019 |
| `/en/blog/edge-first-architecture` | 0.94, 0.93, 0.92 | 0.96 | 1 | 0.92 | FCP 2.0 s, LCP 2.7 s, TBT 0 ms, CLS 0.01 |

- **Findings:**
  1. `target-size` on the language switch (all pages, axe and Lighthouse). Fix without a visible change: let each link's hit area extend 4 px past the slot so it is 26 × 28 px.
  2. `color-contrast` on `/en` (Lighthouse only): the home contact panel's `READY` screen measured 1.01:1 because it was mid-way through the rise-in (`o-armed`, opacity 0.001) when Lighthouse scanned the full page; at rest it is LED on screen glass (12.9:1). Not a real failure for visitors, but a scanner that does not scroll sees it. Possible fix (visible): blocks rise in by moving only, without fading from transparent.
  3. Performance: LCP is the hero headline in Doto; 86 % of it is render delay waiting for that font (Doto is not preloaded; only Hanken Grotesk is). Fix without a visible change: preload Doto too. FCP rose from 1.3 s to about 2.1 s against the baseline; four font families (about 250 KB) and a larger inlined stylesheet are the likely causes and should be measured again after the preload.
  4. Headless Firefox (software compositing, the stand-in for the owner's browser): 17 ms per frame on the home page after the static-mount fix (ADR-031); it was 50 ms with blurred shadows, inset shadows and `soft-light` on the tilting panel.
- **Context:** the reference thresholds in `lighthouserc.json` (0.95 for the blog pages, 1 for accessibility) predate the redesign; the home page meets its 0.90.
- **Waiting for the owner:** nothing; the owner approved all three and they are applied (entry above).

## 2026-10-17 · Baseline when analysis moved out of CI

- **Code:** `main` at 78dfa19 (2026-10-02, PR #17), production build served by the local stack.
- **axe (`e2e/accessibility.test.ts`):** 72 of 72 passing: no violations and no horizontal scroll on any public page, at four widths, in both schemes.
- **Lighthouse:**

| URL | Performance (3 runs) | Accessibility | Best practices | SEO | Best run |
| --- | --- | --- | --- | --- | --- |
| `/en` | 0.96, 0.95, 0.96 | 1 | 1 | 0.92 | FCP 1.3 s, LCP 2.7 s, TBT 30 ms, CLS 0 |
| `/en/blog` | 0.99, 0.99, 0.99 | 1 | 1 | 0.92 | FCP 1.3 s, LCP 2.0 s, TBT 0 ms, CLS 0 |
| `/en/blog/edge-first-architecture` | 0.99, 0.99, 0.99 | 1 | 1 | 0.92 | FCP 1.3 s, LCP 2.0 s, TBT 0 ms, CLS 0 |

- **Findings:** none new. SEO 0.92 is the `robots-txt` audit rejecting the deliberate `Content-Signal` directive; home performance is capped by the hero's LCP on a throttled CPU (both ADR-024, roadmap #16).
- **Context:** in AbanTCon, derived from this template, chasing the Lighthouse gate during a redesign changed the approved design and broke a WebGL scene without any check noticing (AbanTCon `docs/analysis.md`, 2026-10-17). That is why CI no longer runs these checks and agents ask before optimising.
- **Waiting for the owner:** nothing.
