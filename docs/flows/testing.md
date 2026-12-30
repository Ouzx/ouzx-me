# Tests and measurements

```tree
Legend: ① must read
Tests: unit tests next to the code, API tests inside the Workers runtime, end-to-end tests across four screen widths, and analyses only when asked
├── 1. Unit → Vitest in each package, beside the file it covers; `pnpm test` runs them all through Turborepo
│   ├── Web → pure modules only; pages and islands are left to Playwright, with a stand-in origin for the site → apps/web/vitest.config.ts
│   ├── Types → the typed client's contract is a compile-time test → packages/api-client/package.json
│   └── The API → see the next branch
├── 2. API → tests run inside workerd with real bindings, through the Worker's own fetch handler, so the whole middleware stack runs → apps/api/vitest.config.ts
│   ├── Set-up → migrate D1 once per file, empty every table before each test → apps/api/test/setup.ts
│   ├── Helpers → a request through the Worker, a JSON call, and `signInAs(role)` with a real signed session → apps/api/test/helpers.ts
│   ├── Secrets → throwaway values in the config; Turnstile's always-pass test secret
│   └── A runtime quirk → the file-system module cache is off, or a reused worker's warm request exceeds workerd's message limit
├── 3. End to end → the web Worker's production build and an `e2e`-mode build of the API (its secrets from `.dev.vars`), served locally with the same Service Binding, driven by Playwright at 375, 768, 1440 and 2560 px → apps/web/playwright.config.ts ← see [[docs/flows/ci-deploy]]
│   ├── Smoke → the old addresses move for good, /blog is the tape library, a post's tape plays, nothing on or around the television is a link, the feed, the 404, the switches keep their choice, no console errors or CSP violations → apps/web/e2e/smoke.test.ts
│   ├── The admin → signed in, the console runs without console errors or CSP violations → apps/web/e2e/admin.test.ts
│   ├── Signed in → a signed session cookie for the seeded owner, with no OAuth → apps/web/e2e/session.ts#signInAsOwner
│   ├── The data → fixture content and the owner, idempotent → apps/api/seed/e2e.sql
│   ├── The charts → a post with one of each, imported from Markdown as an author would, so its HTML is never stored stale → apps/api/seed/content/charts.en.md
│   └── Prepared → `pnpm e2e:prepare` migrates and seeds the local database → ./package.json
├── 4. Analyses → on request only; each run is saved to the product's analysis log, and fixes wait for the owner's approval
│   ├── Accessibility → axe and horizontal scroll at the same widths, by day and by night, with motion reduced → `pnpm test:a11y` → apps/web/e2e/accessibility.test.ts
│   │   └── The pages → the home page, a post, the 404 and the admin's sign-in → apps/web/e2e/pages.ts
│   ├── Lighthouse → three runs each of the home page and a post, against a local copy of the edge, which compresses text as production does → apps/web/lighthouserc.json
│   ├── The local stack → both Workers on fixed ports, and a third port standing in for the edge → apps/web/scripts/preview-stack.ts
│   └── The log → docs/analysis.md
└── 5. ① Budgets → the client bundles have size limits, checked after a build (`pnpm size`) → apps/web/.size-limit.json
```

Whole files, for a change outside the symbols the nodes name:

- `apps/web/e2e/session.ts`

## Unit

Tests that read the environment (the Worker's bindings) run in the runtime, never mocked in Node. A test of a handler goes through `request`, not a direct call.

## End to end

The preview servers are single-threaded Miniflare processes: more workers only queue requests behind each other, so the suite runs four at a time locally and two on CI, with a retry on CI. `pnpm test:e2e` leaves the accessibility check out (`--grep-invert "axe violations"`); `pnpm test:a11y` runs only that.

## Smoke

The moves it checks: `/en/...` and `/tr/...` to the English page, and the old lists (`/portfolio`, `/blog`, its categories and tags, `/contact`) to their room on the home page, each a shared-cached 301 ([[docs/request]]).

## Analyses

Lighthouse and accessibility are analysis, not autopilot: no rule or budget is a reason to start optimising unasked (workspace rule 18). Lighthouse asserts a floor per category: accessibility and best practices 1 and SEO 0.92 on both pages; performance 0.9 on the home page and 0.95 on a post.

## Budgets

| Bundle | Limit |
| --- | --- |
| The room at rest: the clock, the television's slider and its aerial's test card (home page only) | 2.2 kB |
| The rooms' shelves: rewind and fast-forward (home page) | 1 kB |
| The doors: focus kept in view past the holds, a turned phone kept in its room (home page) | 1.1 kB |
| The television (after first paint, only where a set is shown) | 10.5 kB |
| The VCR: the deck, then its set and hyper-sync's strip after first paint (project pages) | 13 kB |
| React runtime (shared by every island) | 60 kB |
| Admin editor (Tiptap, admin only) | 125 kB |
| Admin app shell | 55 kB |
| All client JavaScript | 380 kB |
