# Operations

```tree
Legend: ① must read
Operations: how ouzx.me runs in production, what is still set up by hand, and the day-to-day commands
├── ① Production → apps/web/wrangler.jsonc
│   ├── The web Worker `ouzx-me-web` → the apex `ouzx.me` as its custom domain (`routes`), `www.ouzx.me` redirected to it by a zone rule → apps/web/wrangler.jsonc
│   ├── Its workers.dev address → redirects to the apex (`WORKERS_DEV_HOST`) ← see [[docs/security]]
│   ├── The API Worker `ouzx-me-api` → no public address, reached only through the Service Binding → apps/api/wrangler.jsonc
│   └── Own resources → D1, R2, queues, the Analytics Engine dataset, the Flagship app, rate-limit namespaces, the Turnstile widget and one cron trigger → apps/api/wrangler.jsonc
├── Local setup → `.dev.vars` from the example file, then `pnpm dev` ← see [[docs/flows/local-setup]]
├── Claude Code on the web → cloud sessions start from the workspace
├── Pending production setup
│   ├── 1. ① GitHub OAuth app → needed to sign in; its two secrets are placeholders until then ← see [[docs/flows/auth]]
│   ├── 2. ① `RESEND_API_KEY` → a placeholder: messages are stored, the owner notification is not sent ← see [[docs/contact]]
│   └── 3. ① `ANALYTICS_API_TOKEN` → a placeholder: stats and vitals are empty until then ← see [[docs/flows/analytics]]
├── Day to day ← see [[docs/flows/ci-deploy]]
│   ├── ① Deploys → from `main` through Workers Builds, one build per Worker, watch paths per app → apps/api/package.json, apps/web/package.json
│   │     by hand: `pnpm turbo run build`, then `pnpm --filter @orkide/<app> deploy`
│   ├── ① Remote migrations → the API's Workers Builds command runs them before every deploy (ADR-020); `package.json`'s `build` and `deploy` don't, so before a manual deploy run `pnpm --filter @orkide/api db:migrate:remote` → apps/api/package.json ← see [[docs/flows/database]]
│   ├── Re-rendering stored bodies → after a renderer change, derive every post's and project's HTML again from its JSON ← see [[docs/flows/rich-text]] → apps/api/scripts/rerender-documents.ts
│   ├── ① Secrets → `wrangler secret put <NAME>` inside `apps/api`, never in git → apps/api/.dev.vars.example
│   │     required: `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `ANALYTICS_API_TOKEN`
│   └── Turborepo Remote Cache in CI → the repo secret `TURBO_TOKEN` and the variable `TURBO_TEAM` → .github/workflows/ci.yml
└── ① Rate limiting is approximate → the bindings are soft abuse damping, not a guarantee → apps/api/src/core/middleware/rate-limit.ts#rateLimit
```

## Production

Production is `https://ouzx.me`: the web Worker `ouzx-me-web` serves the apex as its custom domain, and `www.ouzx.me` redirects to it (a zone Single Redirect rule). Its workers.dev address `https://ouzx-me-web.ouzx.workers.dev` redirects there too (`WORKERS_DEV_HOST`). The API Worker `ouzx-me-api` has no public address (no workers.dev, no preview URLs, ADR-035) and is reached only through the web Worker's Service Binding. Decisions behind this setup: ADR-019 to ADR-021; the security gates in code and at the edge are in `security.md`.

Own resources, all on the account that holds the `ouzx.me` zone: D1 `ouzx-me`, R2 `ouzx-me-media`, queues `ouzx-me-jobs` and `ouzx-me-jobs-dlq`, the Analytics Engine dataset `ouzx_me_events`, the Flagship app `ouzx-me` (`contact-form`, `live-visitors`), rate-limit namespaces 3001/3002, the Turnstile widget `ouzx-me-web` (hostname `ouzx.me`) and one cron trigger.

## Claude Code on the web

Cloud sessions start from the `orkide-solutions` workspace; see `agent-setup.md` in its `docs/`.

## Pending production setup

1. **GitHub OAuth app** (needed to sign in): GitHub -> Settings -> Developer settings -> OAuth Apps -> New. Homepage `https://ouzx.me`, callback `https://ouzx.me/api/auth/callback/github`. Then:
   ```bash
   cd apps/api
   pnpm exec wrangler secret put GITHUB_CLIENT_ID
   pnpm exec wrangler secret put GITHUB_CLIENT_SECRET
   ```
   Both are placeholders until then, so nobody can sign in yet. The first sign-in with an `ADMIN_EMAILS` address creates the `owner` account (sign-up is otherwise closed); add a passkey afterwards.
2. **`RESEND_API_KEY`** is a placeholder: contact messages are stored, but the owner notification is not sent. `pnpm exec wrangler secret put RESEND_API_KEY` with a key from the Resend account (ADR-027).
3. **`ANALYTICS_API_TOKEN`** is a placeholder: create an API token with _Account Analytics: Read_, then `pnpm exec wrangler secret put ANALYTICS_API_TOKEN` (stats and vitals are empty until then).

## Re-rendering stored bodies

Bodies are stored as HTML, so a renderer change (syntax highlighting, ADR-040) reaches existing documents only when they are derived again. After the change is deployed, from `apps/api` with production credentials: `pnpm db:rerender --remote`. It reads every translation, re-renders it locally from its JSON and writes back only the rows whose output changed and that were not saved again meanwhile (`updated_at` unchanged), then prints how many it wrote and skipped. Then purge the caches: save any post and any project in the admin, or redeploy the web Worker.

## Rate limiting is approximate

The `RATE_LIMIT_*` bindings are Workers Rate Limiting: counters are local to one Cloudflare location, cached per isolate, permissive and eventually consistent (the docs say it is "intentionally designed to not be used as an accurate accounting system"). On 2026-10-02 bursts of 14 and 40 invalid POSTs to `/api/contact` on workers.dev, all served from FRA with `cf-connecting-ip` present and the limiter code deployed, returned 422 and never 429. Treat the binding as soft abuse damping, not a guarantee. Contact abuse is bounded by Turnstile; for a hard limit add a WAF rate-limiting rule once a custom domain exists (issue #10). Open question: why 40 sequential requests from one IP in one location did not trip a 10/60s limit.
