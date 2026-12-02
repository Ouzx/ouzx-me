# Running it locally

```tree
Legend: ① must read
Local stack: both Workers run on Miniflare with local D1, R2 and queues, joined by the same Service Binding as production
├── 1. Installed → `pnpm install`, which also installs the git hooks → ./package.json ← see [[docs/flows/workspace]]
├── 2. ① Secrets → the API's `.dev.vars` file, from the example file → apps/api/.dev.vars.example ← see [[docs/flows/auth]]
│   ├── Required → a secret of 32 or more characters and the origin (`http://localhost:4321`)
│   ├── Placeholders → GitHub may stay empty, and `SETUP_TOKEN` creates the first local owner without it (ADR-045); Resend and Turnstile values may be placeholders unless you try those flows; Turnstile's test secret always passes
│   ├── Checked before start → a missing or incomplete file stops `dev` and `preview` with what to do; otherwise the Worker dies at boot with an opaque ZodError → apps/api/scripts/require-dev-vars.ts
│   └── Development mode → `ENVIRONMENT=development` switches the per-IP rate limits off
├── 3. Run → `pnpm dev` starts every app
│   ├── The API → on 8787, through the Cloudflare Vite plugin → apps/api/vite.config.ts
│   ├── The web app → Astro on 4321, which reaches the API through the dev registry → apps/web/package.json
│   └── The config → bindings, queues, cron, the Durable Object, rate limits → apps/api/wrangler.jsonc
├── 4. Database → migrate the local D1 and seed it for the end-to-end run → apps/api/package.json ← see [[docs/flows/database]]
├── 5. Production build → `pnpm build`, then `pnpm e2e:prepare`, then `pnpm test:e2e` or `pnpm lighthouse` ← see [[docs/flows/testing]]
└── 6. Types for bindings → `cf-typegen` writes `worker-configuration.d.ts` from the Wrangler files and the API's `.dev.vars.example`; it is generated and not committed, and Turborepo reruns it when either changes → apps/api/tsconfig.json ← see [[docs/flows/ci-deploy]]
    └── The API's declaration types → emitted for the client package → apps/api/tsconfig.types.json
```

## Secrets

Production secrets live in Cloudflare (`wrangler secret put`), never in git. Locally, `BETTER_AUTH_SECRET` may be any value of 32 or more characters, and Turnstile's test secret, which always passes, is `1x0000000000000000000000000000000AA`. The Vite plugin copies `.dev.vars` into the API's build output, so a build never needs secrets but the preview does.

## Run

The web Worker's own bindings (the API service, assets, the public origin) are in `apps/web/wrangler.jsonc`; its TypeScript config is `apps/web/tsconfig.json`. `docs/operations.md` has the day-to-day notes.
