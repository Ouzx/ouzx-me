# To do

Open items for ouzx.me, in order. ouzx.me was copied from Orkide just before Orkide moved to a blueprint skin; it keeps the Instrument skin.

- [ ] **Take Orkide's changes without its blueprint skin.** Once Orkide's blueprint redesign has landed as design-only commits: `git fetch upstream`, then on an integration branch run `git merge -s ours <last blueprint design commit>` (records the redesign as merged and takes none of it), then `git merge upstream/main` for everything else. Resolve, run `pnpm check`, `pnpm typecheck`, `pnpm test` and the e2e suite, and merge into `main` with a merge commit.
- [ ] **Rebrand as ouzx.me:** name and wordmark, `apps/web/src/shared/site.ts`, `site` in `apps/web/astro.config.ts`, brand drawings (`pnpm --filter @orkide/web brand`, then `media`), the home page's site content (the sections that describe the template), translations and the README.
- [ ] **Own Cloudflare resources** (`derive-project`, phase 5): Workers `ouzx-me-web` and `ouzx-me-api`, D1, R2, queues, an Analytics dataset, rate-limit namespaces 3001/3002 (Orkide has 1001/1002, AbanTCon 2001/2002), a Flagship app, a Turnstile widget for ouzx.me, the Better Auth secret and URL, and its own GitHub OAuth app. The first deploy goes out with `wrangler deploy --secrets-file`; then connect Workers Builds (`main` deploys). Rewrite `docs/operations.md` for these resources.
- [ ] **Domain:** attach `ouzx.me` as a Workers custom domain and redirect `www`. Keep the zone's `_atproto` TXT record (the Bluesky handle).
- [ ] **Work entries:** Orkide (its site and source) and AbanTCon'27 as a recorded demo video served from R2. Project pages need video support first, built in Orkide and merged here.
