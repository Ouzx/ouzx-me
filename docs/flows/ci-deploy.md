# CI and deploy

```tree
Legend: ① must read
① CI and deploy: every push and pull request runs the checks in parallel; a push to main deploys each Worker (`ouzx-me-web`, `ouzx-me-api`) through Workers Builds
├── 1. Setup → one composite action installs the pinned Node and pnpm and the frozen lockfile, shared by every job → .github/actions/setup/action.yml
├── 2. Jobs → a workflow runs them at once, cancelling an older run of the same ref, with read-only permissions and an optional Turborepo remote cache → .github/workflows/ci.yml
│   ├── Lint → Ultracite, Sherif (catalog and range consistency), the i18n build so Knip resolves its output, then Knip for unused files and dependencies
│   ├── Typecheck → every package ← see [[docs/flows/workspace]]
│   ├── Test → every package ← see [[docs/flows/testing]]
│   ├── Build → both Workers
│   ├── e2e → after the build, against a local stack, with Playwright's Chromium; a failure uploads its report
│   │   └── The local stack → throwaway secrets, both Workers built, then migrate and seed; the API's `preview` rebuilds it in the `e2e` mode, which reads them → .github/actions/local-stack/action.yml
│   └── Size → after the build, the bundle budgets ← see [[docs/flows/testing]]
├── 3. Deploy → a push to `main` builds each Worker, with watch paths per app; the API's build command, set in the Workers Builds dashboard (ADR-020), runs the remote migrations first, and each deploy command runs the app's `deploy` ← see [[docs/flows/database]]
│   ├── Manually → build, then `deploy` in the app; the API's `deploy` does not migrate, so run `db:migrate:remote` first → ./turbo.json
│   ├── ① Production builds only → `deploy` is `cf deploy --prebuilt --mode production`, which refuses a build recorded in another mode, such as the `e2e` build a local preview leaves (ADR-053) → apps/api/package.json
│   ├── Remote migrations by hand → `pnpm --filter @orkide/api db:migrate:remote` → apps/api/package.json
│   ├── The API → `ouzx-me-api`, with no public address: no workers.dev, no preview URLs; only the web Worker's binding reaches it → apps/api/cloudflare.config.ts
│   ├── The web Worker → `ouzx-me-web`, the apex ouzx.me as its custom domain; its workers.dev address moves to the site → apps/web/cloudflare.config.ts ← see [[docs/request]]
│   └── Secrets → put in Cloudflare with `cf workers secrets update` inside apps/api, never in git; a build needs none, and production declares only `BETTER_AUTH_SECRET` → apps/api/.dev.vars.example
├── 4. Dependencies → Renovate groups the catalog into one pull request, and keeps TypeScript and Vitest majors back until their blockers clear → ./renovate.json
├── 5. Contributing → the issue forms and the pull request checklist
│   ├── Bug → .github/ISSUE_TEMPLATE/bug.yml
│   ├── Feature → .github/ISSUE_TEMPLATE/feature.yml
│   ├── No blank issues → .github/ISSUE_TEMPLATE/config.yml
│   └── The checklist → .github/pull_request_template.md
└── 6. What to know → production values and the day-to-day commands are in the operations doc → docs/operations.md
```

## Jobs

| Job | Runs | Needs |
| --- | --- | --- |
| Lint | `pnpm check`, `sherif`, the i18n build, `knip` | |
| Typecheck | `pnpm typecheck` | |
| Test | `pnpm test` | |
| Build | `pnpm build` | |
| E2E | `pnpm test:e2e` | Build |
| Bundle size | `pnpm build`, `pnpm size` | Build |

The remote cache needs the repository secret `TURBO_TOKEN` and the variable `TURBO_TEAM`; without them Turbo runs uncached.

## Deploy

Task dependencies are in `turbo.json`: a build, typecheck and test first run the dependencies' builds, `cf-typegen` and the declaration types; `deploy` waits for build, typecheck and test. By hand: `pnpm turbo run build`, then `pnpm --filter @orkide/<app> run deploy`. The ADR log (`docs/decisions.md`) records why the setup is so: one Workers Build per Worker (ADR-020), and the API only behind the web Worker (ADR-035).

The commands live in the Workers Builds dashboard, not in the repository. Each Worker's deploy command is its app's script, run from the repository root: `pnpm --filter @orkide/api run deploy` and `pnpm --filter @orkide/web run deploy` (`run`, since `pnpm deploy` is a pnpm command of its own). Never a bare `cf deploy --prebuilt`: without `--mode` cf skips the check that keeps another mode's build from shipping. The first deploy after the move from Wrangler checks that the Durable Object kept its storage (ADR-053, `docs/todo.md`).

## Secrets

The API needs `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and `ANALYTICS_API_TOKEN`; the rest of its settings are text values in `apps/api/cloudflare.config.ts`. Production declares only `BETTER_AUTH_SECRET` there, so a deploy refuses to run without it; the others are typed by hand in `apps/api/src/secrets.d.ts` and put with `cf workers secrets update <NAME> --type secret_text` (ADR-053). Which of them are still placeholders in production is in `docs/operations.md`.
