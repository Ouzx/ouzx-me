# Architecture Decision Log

Short, dated records of decisions that shape the codebase, numbered in order. Each entry: **context → decision → consequences**.

## 2026-10-01 — Foundations

### ADR-001 · Cloudflare-only runtime, two Workers joined by a Service Binding

- **Context:** `*.workers.dev` is on the Public Suffix List, so two Workers there cannot share cookies.
- **Decision:** `apps/web` serves every request and forwards `/api/*` to `apps/api` through a Service Binding. The API remains independently deployable for the future React Native client.
- **Consequences:** one origin, no CORS for the browser, no extra network hop; CORS is configured only for non-browser clients.

### ADR-002 · `wrangler.jsonc` + `@cloudflare/vite-plugin` now, `cf` CLI later

- **Context:** the `cf` CLI (typed `cloudflare.config.ts`) entered open beta on 2026-09-28 without `tail`, `secret put`, rollback or documented monorepo support.
- **Decision:** stay on Wrangler config, build every Worker through the Vite plugin.
- **Consequences:** `cf migrate` converts Vite-based Workers automatically once `cf` is stable (tracked in the roadmap).

### ADR-003 · pnpm strict catalog

- **Decision:** every external dependency version is declared once in `pnpm-workspace.yaml` (`catalogMode: strict`); packages use `catalog:` and `workspace:*`.
- **Consequences:** no version drift between apps and packages; upgrades are one-line changes.

### ADR-004 · TypeScript 7 (native compiler)

- **Decision:** `typescript@7` for typechecking and oxlint type-aware rules (tsgolint).
- **Consequences:** tooling that needs the legacy TypeScript JS API (e.g. `astro check`) may require a documented, isolated exception.

### ADR-005 · UUIDv7 text primary keys

- **Decision:** every table, including Better Auth's, uses UUIDv7 strings.
- **Consequences:** time-ordered inserts, no enumeration, IDs can be generated offline by clients.

### ADR-006 · Feature modules

- **Decision:** code is grouped by feature (`modules/<name>`), with shared code lifted to `shared/`, `core/` or a workspace package.

### ADR-007 · Content in D1, media in R2

- **Decision:** posts and projects are stored per locale in D1 (Tiptap JSON as source of truth, with rendered HTML and Markdown); media binaries live in R2 with metadata rows in D1.

### ADR-008 · Drizzle ORM v1 (release candidate)

- **Context:** Drizzle v1 is at RC with a frozen API; it ships Relational Queries v2, built-in zod schema generation (`drizzle-orm/zod`) and per-migration folders. Migrating from 0.x later is costly.
- **Decision:** adopt `drizzle-orm@1.0.0-rc` / `drizzle-kit@1.0.0-rc` now.
- **Consequences:** the Better Auth CLI still emits RQB v1 relations, so `auth:generate` strips them and all relations live in `@orkide/db/relations`. Wrangler applies the folder layout through `migrations_pattern: "<dir>/*/migration.sql"`. Casing is set per table via `defineTable`.

### ADR-009 · Paraglide compiled once, explicit locale on the server

- **Decision:** `packages/i18n` owns messages and compiles them once (strategy: url → cookie → Accept-Language → base). The web Worker uses `paraglideMiddleware` with translated route segments; the API passes `{ locale }` explicitly to message functions instead of relying on global state.

### ADR-010 · Auth sessions in D1, throttling at the edge

- **Context:** KV is eventually consistent and has no atomic increment.
- **Decision:** no KV secondary storage for Better Auth; sessions in D1 behind a signed cookie cache, rate limiting through the Workers Rate Limiting binding. Sign-up is closed to `ADMIN_EMAILS`.

### ADR-011 · Vitest 4 across the workspace

- **Context:** `@cloudflare/vitest-plugin` (tests inside `workerd`) supports Vitest `^4.1` only.
- **Decision:** the catalog pins Vitest 4; runtime-faithful tests outweigh the newer major.
- **Consequences:** upgrade to Vitest 5 when the plugin supports it (roadmap).
- **Update 2026-11-12:** Vitest 5. `@cloudflare/vitest-plugin` supports it from 1.4; the catalog takes 1.4.6, the last release that pins the same Zod as the app. The plugin pins its own Wrangler and Miniflare for the test pool, so unit tests run on a newer `workerd` than `vite dev` and the e2e preview until the root Wrangler catches up.

### ADR-012 · Cloudflare Flagship for feature flags

- **Decision:** flags live in the `orkide` Flagship app; `apps/api/src/core/flags.ts` is the typed registry (key, fallback, visibility). Public flags are served by `GET /api/flags`; any route can be gated with `requireFlag()`.

### ADR-013 · Workers Cache with cache tags (supersedes the KV response cache)

- **Context:** Workers Cache is a tiered, request-collapsing cache in front of the Worker. It works on `workers.dev` and through service bindings, is keyed by path + query, and supports global purges by `Cache-Tag` from any handler.
- **Decision:** `cache.enabled` on the API. Every response is `private, no-store` by default; reader routes opt in with `shareable(tag)`, which only shares responses whose locale is explicit in the URL (cookies are not part of the cache key). Writes call `purge(tag)`.
- **Consequences:** no KV cache layer and no `CACHE` binding. Locally (Miniflare) there is no Workers Cache, so purging is a no-op there.

### ADR-014 · Web Worker: Hono in front of Astro, pages cached in the Worker's own cache

- **Context:** Workers Cache is scoped per Worker (and per entrypoint), so the API cannot purge pages cached by the web Worker. Pages are server-rendered from API data.
- **Decision:** `src/worker.ts` is a Hono app: `/api/*` goes to the API over the Service Binding, everything else through `astro/hono`. Pages opt into Astro route caching (`cacheCloudflare()`, `Cloudflare-CDN-Cache-Control` + `Cache-Tag`) for 5 minutes with a day of stale-while-revalidate. Admin writes pass through the forwarder, which reads the `orkide-purge-tags` header set by the API's `purge()` and purges its own tags. Scheduled publishing (cron, no request) is bounded by the 5-minute freshness — the cron's own cadence.
- **Consequences:** every page must be a pure function of its URL: theme and locale preferences stay client-side (pre-paint script, localStorage, cookie only for the unprefixed redirect), and unprefixed URLs redirect with `private, no-store`.

### ADR-015 · Hashed CSP owned by Astro

- **Decision:** `security.csp` emits the `Content-Security-Policy` header (script/style hashes per build); Hono's `secureHeaders` sets every other header and never CSP. The single hand-written inline script (pre-paint theme) is a constant whose hash is computed in `astro.config.ts`. No `define:vars` scripts, no inline `style` attributes, no server-rendered React `<form action>` (React inlines a replay script).
- **Consequences:** the Paraglide runtime and message catalog stay out of client bundles too — islands receive server-rendered strings as props.

### ADR-016 · `astro-check` with a private TypeScript 6

- **Context:** `astro check` needs the TypeScript JS API, absent from TypeScript 7.0; its successor (`@astrojs/ts-content-mapper`) requires 7.1 (nightly only).
- **Decision:** `.pnpmfile.cjs` gives `@astrojs/check` and `@astrojs/language-server` their own `typescript@6`; `apps/web` runs the standalone `astro-check` binary (the `astro check` wrapper refuses when the workspace TypeScript is 7). Everything else stays on TypeScript 7 (ADR-004).
- **Consequences:** remove the hook and switch to the content mapper once TypeScript 7.1 is stable (roadmap).

### ADR-017 · Media pipeline with fingerprinted outputs

- **Context:** hand-made art arrives as large PNG/MP4 originals; the site needs responsive AVIF/WebP, posters, icons and stable URLs for crawlers and email clients.
- **Decision:** originals stay out of git (`design/incoming/`); `scripts/media.ts` (sharp + ffmpeg) writes responsive variants and a typed manifest into `src/assets/media/` (imported as URLs, so Vite fingerprints them and they are served immutable), stable-URL files into `public/media/`, and icons into `public/`. Pages use `<Picture>`/`<MediaSlot>`; the hero keeps the artwork as its LCP image and layers WebGL pollen over it.
- **Consequences:** builds need no image processing at runtime (no Images binding transformations for site art); regenerating is one command.
- **Update 2026-10-18:** the Instrument skin draws its imagery in code; only the stable files and icons remain (ADR-031).

### ADR-018 · Admin is a client-side app with client Paraglide

- **Context:** the dashboard is private, interactive and never cached, so ADR-015's server-rendered-strings rule buys nothing there, while threading every string through props would bloat each admin component.
- **Decision:** `/admin/**` is one Astro page that checks the session on the server over the Service Binding, then mounts a `client:only` React app (TanStack Router + Query) that imports Paraglide messages directly. RBAC is enforced again by the API on every request. A 429 from `get-session` is retried quietly (backoff, `Retry-After` honoured, capped) and then shown as a translated message with a 429 status; only a real 401 or an absent session redirects to sign-in.
- **Consequences:** the admin bundle carries the message catalog (public pages still do not); the admin shell stays `private, no-store` and `noindex`.

### ADR-019 · Production on workers.dev with placeholder GitHub OAuth secrets

- **Context:** the production GitHub OAuth app is created by hand, but `@orkide/auth` validates `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET` at module load, so a Worker without them does not boot. Resend's shared `onboarding@resend.dev` sender only delivers to the account owner, and Analytics Engine must be enabled once in the dashboard before a Worker can bind it.
- **Decision:** the first deploy ships both secrets as the literal `unset-see-morning-todo` so the Workers start and the public site works; sign-in stays impossible until real OAuth credentials replace them. `ANALYTICS_API_TOKEN` is a blank string (the stats code treats blank as "not provisioned"). Secrets are uploaded with `wrangler deploy --secrets-file` from a git-ignored file, never committed.
- **Consequences:** no production owner can sign in until the OAuth app exists; visitor auto-replies to addresses other than the owner's fail and end in the DLQ until a sending domain is verified (roadmap: custom domain).

### ADR-020 · Auto-deploy with Workers Builds, one build per Worker

- **Context:** both Workers live in one repository and `web` reaches `api` through a Service Binding.
- **Decision:** Workers Builds (Cloudflare's Git integration) builds each Worker from `main` with watch paths (`apps/<app>/*`, `packages/*`, lockfile, workspace and turbo config; `*.md` and `docs/*` excluded). The API build also runs `d1 migrations apply --remote` before `wrangler deploy`. CI (GitHub Actions) only verifies; it holds no Cloudflare credentials.
- **Consequences:** a change to `packages/*` triggers both builds in parallel, so a breaking API change must stay backward compatible for the length of one deploy. Deploys are gated by Cloudflare's builds, not by CI; a failing CI run on `main` does not roll back a deploy.

### ADR-021 · CI hygiene: Sherif, Knip, grouped Renovate

- **Context:** strict catalog mode already stops version drift on `pnpm add`; nothing stopped dead dependencies or hand-edited ranges.
- **Decision:** CI runs `ultracite check` (plus Prettier for `.astro`), Sherif, Knip, typecheck, tests and build. Knip checks files, dependencies, unlisted imports and binaries; unused-export reporting is off because Astro islands (default exports mounted through `client:*`) and tool entry points are not always followed. Renovate groups all `pnpm-workspace.yaml` bumps into one catalog PR and holds back the majors listed in the roadmap.
- **Consequences:** unused exports must be reviewed by hand (a Knip run with exports enabled lists candidates). Turborepo Remote Cache is wired through optional `TURBO_TOKEN` / `TURBO_TEAM`.
- **Update 2026-11-12:** Prettier is gone. Oxfmt 0.78 formats `.astro` files itself (`astro: true` in `oxfmt.config.ts`, Tailwind classes sorted as everywhere else), so `ultracite check`/`fix` cover them.

### ADR-022 · The Paraglide config is force-tracked

- **Context:** Paraglide only reads `paraglide.config.ts` from inside the inlang project directory, and inlang's own `project.inlang/.gitignore` ignores everything except `settings.json`. The config (URL patterns, route strategies, `emitTsDeclarations`) was therefore never committed: local builds worked, but every clean clone (CI, Workers Builds) compiled default strategies and served 404 for every page.
- **Decision:** `packages/i18n/project.inlang/paraglide.config.ts` is added with `git add -f`; tracked files ignore the nested ignore rule.
- **Consequences:** never delete it from the index; a clean-clone build (`pnpm i && pnpm turbo build`) is the check that nothing else is hiding behind an ignore rule.

## 2026-10-02 — Quality gates

### ADR-023 · End-to-end and accessibility checks against the production build

- **Context:** unit tests cannot see CSP violations, hydration failures, layout overflow or contrast problems, and the layouts are fluid from phone to 4K.
- **Decision:** Playwright (`apps/web/e2e`) drives the real build of both Workers locally (`vite preview` + `astro preview`, joined by the same Service Binding as in production) against a throwaway D1 database migrated and seeded by `pnpm e2e:prepare` (`apps/api/seed/e2e.sql`). One Chromium project per width (375, 768, 1440, 2560 px); every public page, the 404 and the admin sign-in run axe-core (WCAG 2.0 to 2.2 A/AA plus best practices) in light and dark, assert no horizontal scroll, and the key pages assert a clean console (which is where CSP violations surface). Violations are fixed, never suppressed.
- **Consequences:** `pnpm build` must precede `pnpm test:e2e`. CI runs the suite in its own job with a placeholder `.dev.vars` (`.github/actions/local-stack`). The API's per-IP rate limits are skipped when `ENVIRONMENT=development`, and for calls without `cf-connecting-ip` (the web Worker's server-side renders over the Service Binding, which would otherwise share one key and throttle every visitor together).

### ADR-024 · Lighthouse CI with honest budgets

- **Context:** the goal was 100 in all four categories on the home page, the blog index and a post, measured with Lighthouse's default mobile profile against the local build.
- **Decision:** `@lhci/cli` (`apps/web/lighthouserc.json`, 3 runs per URL, best run asserted) runs against `scripts/preview-stack.ts`, which adds a small compressing front (brotli/gzip, like the Cloudflare edge; Miniflare serves text uncompressed and would fail "enable text compression" for a reason production does not have). Stylesheets are inlined (`build.inlineStylesheets: "always"`; Astro hashes them into the CSP), which removed the render-blocking request. Accessibility and Best Practices must be 100. Performance must be at least 0.95 on the blog pages and 0.90 on the home page; SEO at least 0.92.
- **Why not 100:** SEO loses 8 points to one audit, `robots-txt`, which rejects the `Content-Signal` directive in `robots.txt` as unknown. That directive is the site's deliberate, explicit AI-usage policy (contentsignals.org), so it stays; Lighthouse's validator simply does not know it yet. Performance is capped by the simulated 4x CPU / slow-4G profile: the blog pages score 0.99 (FCP 1.3 s); the home page is 0.93 to 0.97 because its LCP is the hero poster inside a blurred, masked stack of layers on a throttled CPU.
- **Consequences:** raise the thresholds when either cause is removed (tracked in the roadmap). CI uploads the reports as an artifact.
- **Update 2026-10-17:** CI no longer runs Lighthouse; it is an analysis run on request (ADR-028).
- **Update 2026-10-02:** five-run medians on the home page are 98 (LCP 2.0 s, TBT about 125 ms). The run-to-run swing comes from Total Blocking Time, mostly the pollen layer's WebGL setup, which headless CI renders on the CPU. The hero no longer hydrates a React island to schedule that layer; a plain script does it, so the home page ships no framework runtime (6 instead of 10 scripts, 127 instead of 194 KiB of JavaScript). Loading the poster eagerly at high priority did not move LCP, which is dominated by render delay, so it stays lazy.

### ADR-025 · size-limit budgets per client bundle

- **Context:** the only guard was Vite's `chunkSizeWarningLimit`, which warns and does not fail.
- **Decision:** `apps/web/.size-limit.json` enforces brotli budgets on the built `_astro` assets: the lazy hero scene (Three.js) 115 kB, the React runtime 60 kB, the admin editor (Tiptap) 125 kB, the admin shell 55 kB, all JavaScript 480 kB. There is no CSS budget: the stylesheet is inlined into each document (ADR-024). Each sits about 5 to 10 % above today's size. `pnpm size` runs in CI after a build.
- **Consequences:** a dependency bump that grows a bundle fails the Bundle size job and must either be justified by raising the number in the same PR, or fixed.
- **Update 2026-10-18:** the hero-scene budget went with the scene; a budget for the skin's motion and front panel (8 kB) was added and all client JavaScript lowered to 380 kB (ADR-031).
- **Update 2026-11-13:** the front panel's budget went with the Instrument; the living room has three (ADR-036): the room at rest and the radio 2.2 kB, the television and camera 11.5 kB (loaded after first paint, only where a set is shown), the sound 1.5 kB.

### ADR-026 · Treat Workers Rate Limiting as best-effort

- **Context:** production bursts above the configured 10/60s never produced a 429 (see `docs/operations.md`); Cloudflare documents the binding as per-location, per-isolate cached and permissive.
- **Decision:** keep the bindings as soft damping; rely on Turnstile for the contact form and plan a WAF rate-limiting rule on a custom domain for hard limits. Local tests still prove the limiter runs before validation.
- **Consequences:** do not promise strict throttling in product docs; revisit when the custom domain lands.

## 2026-10-02 — Email

### ADR-027 · Owner notification only; no visitor auto-reply

- **Context:** production sends from `onboarding@resend.dev`, which Resend only delivers to the account owner, so the `contact.acknowledge-sender` job failed for every visitor and ended in the dead-letter queue. This is a template project that stays on `workers.dev`, so a verified sending domain is not planned.
- **Decision:** remove the visitor acknowledgement entirely (job type, enqueue, handler, email template, `email_contact_ack_*` messages) rather than hide it behind a flag. `contact.notify-owner` remains the only email.
- **Consequences:** visitors get no confirmation mail; the form's on-page success state is the only feedback. Re-adding it later means a verified domain, a new job type and a template. The custom domain (#10) is no longer a blocker for email.

## 2026-10-17 — Analysis on request

### ADR-028 · Lighthouse and accessibility are analysis, not gates

- **Context:** the Lighthouse assertions (ADR-024) and the axe e2e suite failed CI on any score below threshold, and the rules asked for every change to be "accessible and fast". Agents treated a failing score as an instruction and optimised on their own, including changes visitors can see.
- **Decision:** CI no longer runs Lighthouse, and `pnpm test:e2e` skips the axe suite (`pnpm test:a11y` runs it). Both are analyses the agent may offer after building a feature and runs only when the user agrees. Every run is saved to `docs/analysis.md`; fixes need the user's go-ahead, and a fix that changes what visitors see needs approval for that change (AGENTS.md rule 18). `lighthouserc.json` keeps its thresholds as the reference the analysis reports against.
- **Consequences:** regressions in accessibility or speed are no longer caught automatically; they surface when an analysis is run. The size-limit budgets (ADR-025) still run in CI.

## 2026-10-18 — From the first derived product

### ADR-029 · A motion switch on top of the system setting

- **Context:** the first product derived from Orkide added a site-level way to turn motion off, because visitors who find the motion distracting rarely know about the operating system's setting. Orkide has motion too (the pollen layer, the spotlight, scroll reveals).
- **Decision:** a "Reduce motion" switch in the footer stores `orkide-motion=off` in `localStorage`. The pre-paint head script (the theme script, already hashed into the CSP) sets `html.calm` before first paint. `html.calm` does what `prefers-reduced-motion: reduce` does: CSS animations and transitions stop, scroll reveals stay put, the pollen layer unmounts (and mounts again when motion returns, via `motionchange`), and the spotlight rests. The switch is hidden when the system already reduces motion. Scripts ask `motionAllowed()` (`shared/motion/motion.ts`).
- **Consequences:** pages stay identical for every visitor (the choice lives client-side, rule 16). New motion must check `motionAllowed()` or sit under the global rules in `globals.css`.

### ADR-030 · Site content as validated sections, edited in the admin

- **Context:** the home page's words were Paraglide messages, so changing them meant a deploy. Every product built on Orkide needs its owner to edit page copy, and per-section tables with their own endpoints and screens are a lot of code for a few fields each.
- **Decision:** each section is a JSON document per locale in `site_block`, validated by its Zod schema in `@orkide/validators/site`; types are inferred from the schemas and the shipped content lives in `@orkide/validators/site-defaults`. `GET /api/site` returns the edited sections, shared-cached under the `site` tag; saves and resets purge it. Pages call `loadSite(locale)` (`modules/home/site.server.ts`), which puts the saved sections over the shipped ones and falls back to them if the API is unreachable. The admin's **Site content** screen builds its forms from each section's JSON Schema (served by the API, so no Zod ships to the browser) and the API validates every save. Owners and editors edit; viewers read. Orkide ships one section, `hero`; interface chrome stays in Paraglide.
- **Consequences:** a stored section that no longer matches its schema is ignored and the shipped content shows until it is saved again. A new section means a schema in `site.ts`, its shipped content in `site-defaults.ts`, labels in `modules/admin/site/labels.ts` and the page reading it through `loadSite` (tagged `site`).

## 2026-10-18 — Instrument

### ADR-031 · The Instrument skin (superseded by ADR-036)

- **Context:** the first look (glass panels, an orchid-and-aurora palette, a Three.js pollen scene over hand-made art) was replaced by a new identity chosen from built prototypes (the Web Experiment Atlas, catalog entries SP-04, MO-05 and SN-01). Orkide is also the template every product derives from, so the look has to be swappable without touching page structure.
- **Decision:** the site is a hand-built device. The home hero is a front panel (an LED display that types the headline, knobs that turn through the latest posts and work, keycaps, a speaker grille, page lamps); listings and posts are pages of a manual (§ numbers, specs, a reading dial); projects are cartridges that tilt with a holographic glare; the footer is the back panel; the admin is service mode. Under the panel, a signal chain (`stack`, a second site-content section) walks one request from the edge to the last pixel and reads this page load's own timings in the visitor's browser, so the cached HTML stays the same for everyone. Two more sections describe the template itself: "Inside Orkide" (meters and the features that matter) and "Build on it" (clone, run, reskin); like the hero, all of them are site-content sections the owner edits. The skin lives in `packages/ui`: tokens in `src/tokens/tokens.json` (W3C Design Tokens, light and dark) built by `scripts/tokens.ts` into `tokens.css`, `tokens.ts` and a computed contrast table; the component classes in `styles/kit.css`, shared by Astro markup and the React kit (`src/kit`, Base UI behaviour under our styles); `motion/motion.ts`, `effects/*` and `styles/motion.css`; four fonts (Saira, Hanken Grotesk, Doto, Martian Mono) through the Astro Fonts API. shadcn is parked in `src/shadcn` (ignored by Knip) with its names aliased onto the skin. `packages/ui/DESIGN_SYSTEM.md` explains how a product replaces the skin.
- **Motion:** an enhancement over a designed resting state. The site-wide layer (tilt, magnetic keys, rising blocks) and the panel's typing, grille and lamps load after first contentful paint only when `motionAllowed()`; knobs work for everyone and snap instead of springing when motion is reduced. Reduced motion keeps every part in place, answers hover and press with colour, and cross-fades page changes. Sound (synthesized clicks and pentatonic notes, Web Audio) is off until the visitor switches it on in the header.
- **Consequences:** the Three.js pollen scene, its `hero-scene` flag, its size budget, the `three` dependency, the spotlight, the orchid mark and the responsive-picture part of ADR-017 (`Picture`, `MediaSlot`, the manifest, the videos) are removed; the media pipeline keeps the stable files and icons, and `pnpm --filter @orkide/web brand` draws their originals from the tokens. The `hero-scene` flag can be deleted from the Flagship dashboard. Every interface string is still a Paraglide message (the panel's labels are new messages); the hero's words stay admin-editable (ADR-030).

## 2026-11-12 — Security gates

### ADR-035 · The API only behind the web Worker, and gates at the edge

- **Context:** a security review found the zone's protection could be walked around. The API Worker answered on its own workers.dev address and on public preview URLs of every uploaded version (old versions and branch builds included, with production bindings), and the web Worker forwarded `/api/*` on its workers.dev address before redirecting. Neither address is in the custom domain's zone, so no WAF or rate-limiting rule applies there. The workers.dev redirect also resolved the path as a URL, so `//evil.example/x` sent visitors to another host.
- **Decision:** the API Worker has no workers.dev address and no preview URLs (`workers_dev: false`, `preview_urls: false`); the Service Binding is its only door. The web Worker keeps its workers.dev address for old links but no preview URLs, and redirects every request there first (301 for GET and HEAD, 308 otherwise), building the target on the public origin with `onSite()` so the path stays a path. At the edge, the zone runs Full (strict) TLS with 1.2 as the minimum, DNSSEC, CAA records for Cloudflare's certificate authorities, SPF `-all` and DMARC `p=reject` (the products send mail from their mail provider's domain), one custom rule that blocks exploit-path probes (PHP, WordPress, dotfiles, CGI) and the one free rate-limiting rule on the form and sign-in endpoints. The Workers' rate-limit bindings stay as the per-isolate first line (ADR-026). Bot Fight Mode stays off: no rule can skip it, and its injected script conflicts with the hashed CSP.
- **Consequences:** branch builds still upload versions, but without a reachable URL. A product that wants preview links protects them with Cloudflare Access instead. A product that later sends mail from its own domain updates SPF and DMARC before switching.

## 2026-11-13 — The living room

### ADR-036 · The living-room skin (supersedes ADR-031)

- **Context:** the Instrument (ADR-031) did not click for the owner. A redesign explored as prototypes (the "living room" artifact, two rounds) was chosen: ouzx.me as a 1960s living-room set, built around motion and broadcast television, with no video files.
- **Decision:** the site is a living-room set. The home page is the room, drawn as server-rendered SVG on a 1600 × 1000 stage scaled to cover the screen: a television, a valve radio, a sideboard, a window with the sky, a sunburst clock. The television plays the station's programmes (an ident written by an oscilloscope beam, the owner's name, previews of the latest projects and posts) on a 640 × 480 canvas through a WebGL picture-tube pass (curvature, scanlines, shadow mask, bloom, snow), with a 2D fallback, and lights the room with its picture; at rest it shows a designed still frame. Scrolling dollies the camera into the screen, which turns to tonight's listings. Projects are VHS tapes on a teak shelf, posts are cassettes in a rack, the site's links are stations on the radio, and the footer is the close-down: the station's test card on a little set whose power key is the motion switch (ADR-029). The masthead's lamp is the theme switch: afternoon is light, evening dark. Every page has its room: the portfolio is the tape cabinet and a VCR per project, the blog a cassette rack, a deck per post, a label maker per tag and a divider per category, the contact page the telephone, and the 404 and the 500 the set off the air. Two surfaces share one class contract: the set (`o-set`, the default on public pages: wall, teak and the darkened room) and paper (`o-paper`, the default in the admin and for documents); a surface remaps `ink`, `line` and `focus`, so components read on either. The tokens gain two groups that are the same in both lights, `paint` (what the room's objects are made of) and `picture` (what the television shows), so drawings and canvases take every colour from tokens too. Six families through the Astro Fonts API, with latin-ext for Turkish: Jost, Newsreader, Michroma, VT323, Courier Prime and Caveat Brush.
- **Motion:** an enhancement over a designed resting state: the room, the still frame, the shelf, the rack and the radio's stations render and work without JavaScript. The television script loads after first contentful paint, only when `motionAllowed()` and only on pages with a television; the ambient life (clouds, steam, a leaf, dust in the beam, the radio's tuning eye) is CSS and stops under reduced motion and `html.calm`. Sound is the room's synthesizer (clicks, keys, static, a chime, the radio between stations), off until the visitor switches it on.
- **Consequences:** supersedes ADR-031. Removed: the front panel with its knobs, typing display, speaker grille, page lamps and signal chain; the `tilt`, `magnet` and `knob` effects, `motion/motion.ts`, the shared frame loop and the reveal; the home page's Stack, Inside and Derive sections (their site-content schemas stay in `@orkide/validators`, so upstream merges stay clean, but nothing renders them); Saira, Hanken Grotesk, Doto and Martian Mono; the header's mobile menu (the navigation takes a second row). A shelf with one or two tapes and a rack with no cassettes are designed states, not gaps (`packages/ui/components.md`).
- **Update 2026-11-13 (the telephone and the off-air pages):** the contact page is the telephone bench (a rotary telephone that dials while a message is on its way, and a pink message pad that is the form, on its own `pad` paint); the 404 and the 500 are the set off the air (`modules/offair`): channel 13 in snow and the stand-by slide, as stills at rest and live with a tuning knob when motion is allowed. The teak error panel, the cabinet surface (`o-device`), its screws and caret are gone; the admin's sign-in is on paper under the station mark. The brand files are redrawn from the station mark (the favicon and app icon fold it into a square on the wall's teal; the link previews show the television on the wall), and the email takes the paper's colours. The television's code is now a chunk shared by the room and the off-air set (`station.*.js`), so its size budget (ADR-025) counts that chunk, and the off-air set has its own (11 kB).
- **Update 2026-11-13 (the tapes and the cassettes):** the portfolio is the tape cabinet (`modules/portfolio`: a shelf and an index card per project) and each project a VCR: its H2s are chapters with tape-counter readings, the deck's keys move between them or play the page at reading speed, and the set shows the tape's title card and chapters; hyper-sync adds its LED strip and remote. A cross-document View Transition carries the tape from its shelf into the deck and back. The blog is a cassette rack with category and tag filters as links (`modules/blog`), each post a deck whose tracklist is its H2s, each tag a label maker and each category a divider; a post's cassette takes its colours from its id, the same on every page. The Instrument's running heads, reading dial, entries, spec cards and cartridges are gone. The television's code is now a chunk of its own (`tv.*.js`) that the room, the off-air set and the VCR share, and each of their budgets counts it: the room's set 12 kB, the off-air set 11.5 kB, the VCR with hyper-sync's strip 13 kB.
- **Update 2026-11-13 (the owner's review, removals):** the site is light (afternoon) until the visitor picks night; it no longer follows the system preference. The lamp became a day/night slide (sun and moon) in the footer, beside the language switch, which left the masthead too; the room's lamp hot spot is gone, the room still changes with the light. The room is a still hero: no pinned camera, no scroll zoom, no pointer parallax; the television still plays and its knob still turns. Sound (the synthesizer, its switch, every cue) and the radio (the home page's section, the set on the sideboard, their paint) are removed. The footer drops its S/N line and its links are gold and underlined; the home page's tapes are headed "Projects"; the shelf's and rack's text calls to action grow to 12 px. Budgets (ADR-025): the room at rest 1 kB, the sound budget is gone.
- **Update 2026-11-13 (the house: pages and transitions):** the home page is the whole house, so the list pages are gone: `/portfolio`, `/blog` (with its pagination), `/blog/category/*`, `/blog/tag/*` and `/contact`, in both languages (`/tr/portfolyo`, `/tr/iletisim`…). The middleware answers their old URLs with a permanent redirect to the room on the same language's home page (`/en#projects`, `/tr#writing`, `/en#contact`), shared-cacheable because the target depends on the URL alone; unprefixed paths still get the visitor-dependent locale redirect first. The masthead names the rooms (Projects, Writing, Records, Contact) and marks a detail page's room; the sitemap lists the home page and the documents; tags and categories are labels; breadcrumbs are the home page and the document; the feeds link to the writing room and keep the blog's old address as their id. The cabinet, the rack's listing, the label maker and the divider are removed. A project's and a post's text sits on a sheet of paper (`o-sheet`) that takes the larger share of a wide screen beside the sticky player; phones show the player first. The VCR's tape and the deck's side play from the moment the page opens (motion allowed) instead of following the scroll, and the deck's reels always turn. Page changes are cross-document View Transitions: a channel change, and between the house and a project or a post the tape or cassette flies between its room and the player; the script that names them is a second hashed inline script in `<head>`, so it hears `pagereveal` before the first render. No motion, no transition.
- **Update 2026-11-13 (the den and the study):** the shelf and the rack become two rooms of the house on the home page, drawn like the living room, each holding everything published: the den (`#projects`) stands every project's tape on a teak credenza against avocado wallpaper, each with its own play key on the credenza's door; the study (`#writing`) puts every post's cassette in a bay of a teak bookcase on oxblood wallpaper, with its title, summary, running time, labels and play key. Both scroll sideways natively with snap points and rewind/fast-forward keys (never the vertical wheel); "see all" links are gone, the rooms are all of it (posts up to the API's page of 50). The tapes and cassettes are the house's own make, ouzx magnetic: the station mark and "Magnetic" replace the VHS mark and "ouzx.me video". A wide wordmark prints on a band across the sleeve. New paint `den`, `den-2`, `study`, `study-2`; `Shelf.astro` and `Rack.astro` are deleted. Budget (ADR-025): the rooms' keys 1 kB.
- **Update 2026-11-13 (the house: the living room and the doors):** the site becomes a house scrolled through, room by room, with a door between rooms that opens and closes with the scroll (a CSS view timeline; at rest, and without support or motion, it stands open). The living room is recomposed so the television, the coffee table and the couch always stay in view: the stage is scaled to fit a box around them in the free part of the hero instead of covering it, and the wall and the floor are drawn past the stage; the words keep the wall on the left on wide screens, so they no longer meet the clock. The armchair seen from behind becomes a couch turned 45° on the right with a cat asleep on it (its tail sways while motion is allowed); the tea is a cup of coffee; the coffee table is drawn in the room's perspective with two films on tape and a recorded one; the sideboard's top holds a vase of dried stems, books and the lamp. The television is a slider of programmes every visitor can turn (stills in a scroll-snap list; keys on the set, arrow keys, a swipe or a drag, lamps under the screen), each project's programme links to it, and the live picture plays the programme on screen and moves on by itself until the visitor takes the controls. Tonight's listings and the snow channel are gone. Budgets (ADR-025): the room at rest 2 kB (the slider's controls work for every visitor, not only with motion), the television 10.5 kB.
- **Update 2026-11-13 (the record room and the outdoors):** the home page gains two rooms (`modules/home/rooms`). The record room is a music corner papered in mustard: the owner's unused design prototypes are records on a ledge (`records.ts`: slug, date, what it was for, title and note per locale, the label's drawing and paint), and picking one, a radio button so it works without JavaScript, puts it on the turntable on a teak bench (the record drops, the arm swings over, the platter turns at 33⅓ while motion is allowed) and offers to open it. The prototypes are copies under `public/records/<slug>/` made by `scripts/records.ts`, which serves their fonts next to them instead of from Google Fonts (visitors' addresses stay with us) and drops the editor's runtime; `public/_headers` sandboxes them (an opaque origin with no way to the site's cookies, storage or API, a policy that loads only their own fonts and images and sends nothing) and keeps them out of search; the copies no longer name the owner's city. The outdoors is the front of the house under the day or night sky, the contact form is the note you leave and the mailbox takes it (its door drops open while the message is on its way, its flag goes up when it arrived); the form's island loads when the garden comes into view, so Turnstile does too. GitHub, LinkedIn and X are links on things by the door: the cat flap, the doorbell's enamel plate, the birdhouse. The record room's script (the ledge's keys) is about 0.5 kB.
- **Update 2026-11-13 (the radio and the error pages):** the masthead gains a radio, at the owner's request: a teak tabletop set drawn front on, off until the visitor switches it on (it never autoplays and fetches nothing before), whose knob tunes to the next song. While it plays, the dial and the pilot lamp glow and a paper tag hangs under the masthead with the song's credits (the title linked to its source, the artist, the licence linked to its deed), as CC BY asks. It is our own station, since SomaFM forbids embedding its streams: a playlist of tracks licensed for reuse (CC BY 4.0 or CC0, `shared/radio/playlist.ts`), hosted in R2 behind the media route, because Safari plays audio only from a server that answers Range requests and Workers Static Assets does not; the masthead shows the radio once a track's file is there. The tab's session remembers it (on, the song, how far in), so the music carries on from page to page; a new visit starts off, and a browser that blocks the resumed play leaves it off. The masthead takes two rows below 48rem (the brand and the radio, then the rooms), and the two-row height now applies on phones (the token's unlayered value used to beat it). The 404 and the 500 show the station's test card on its little set, its clock ticking, in place of the television off the air: channel 13's snow, the stand-by slide and their tuning knob are gone. Budgets (ADR-025): the radio's script is inlined, about 1 kB compressed; the off-air set's budget is gone.
- **Update 2026-11-13 (the house tour: the den):** the den is drawn straight on, like every room of the tour, and holds any number of projects in one screen: a teak cabinet whose upper shelf stands the first five tapes in the API's order face out (featured, the owner's order, then the newest; their colourways still follow that order), each with a PLAY key on the rail (`m.den_play`), and whose lower shelf stands every other project spine out, printed in its sleeve's colours with its title down it; sliding doors close what the spines leave. About thirty tapes stay in view on a landscape screen, more make the cabinet longer and it scrolls sideways (phones always do). A spine is an `o-tape` link with no sleeve, so the page transition flies it whole. A VCR blinking 12:00, a fat lava pot and two film reels stand on the cabinet, a snake plant and a camcorder on its tripod on the rug; dust turns in the afternoon beam (CSS, stopped without motion). The plant, the pot, a reel and the lava lamp answer a poke (`poke.ts`; the lamp is a switch); the tripod lamp is gone. The rooms' shared floor (`Floor.astro`) lays its boards flat, along the wall, under a rug of any number of rings. No new script.
- **Update 2026-11-14 (the tour: the living room and the doors):** the house is a tour told by scrolling, and every room is drawn straight on (front elevations, depth by overlap, flat shadows and light). Each door is a passage: a tall section whose stage stays on screen while a CSS view timeline, inset by the masthead, brings the leaving room's papered wall closer until the door fills the screen, swings it open onto the next room's paper and light, and passes through as that paper settles at its own scale; scale, translate and opacity only, the page keeps its native scroll and the rooms' anchors land at their start. Without scroll-driven animations or motion a door is a short band standing open. It is the one scroll-driven camera the owner asked for, between rooms; the hero stays still. The living room has a single armchair facing the room with the cat asleep on it, a boomerang coffee table with only the coffee, floorboards along the wall and the clock on the left; the clouds stay behind the glass, more dust turns in the light, and the lamp (a switch), the pothos and the cat answer a poke. The outdoors leaves the home page for the footer, which the front door opens onto. Budgets unchanged: the doors are CSS.
- **Update 2026-11-14 (the study, where the writing is recorded):** the study is drawn straight on, like the rest of the house now, and holds every post in one screen on desktops: a teak cassette cabinet whose top shelf shows the three newest face out with their labels and play keys, and a rack below where every older post stands spine out, four to a row, its title in felt-tip, books filling the rows still free. Beside it the writing desk with a banker's lamp, a reel-to-reel recorder (its reels turn and its needles move while motion is allowed) and a desk microphone, under a wall shelf with a radio-cassette and books; a kilim runner lies on the floor. The lamp switches and the microphone, the radio and the books answer a poke; dust turns in the afternoon beam and in the lamp's light after dark. The study no longer scrolls sideways and loads no script of its own (the rooms' keys stay the den's). A spine carries `o-cassette`, so it flies into the deck like a cassette. The cassette's label prints "Magnetic" under the maker's mark.
