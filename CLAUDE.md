# ouzx.me

ouzx.me is Oğuzhan Kandakoğlu's personal site: a blog, a portfolio, and the work built on Orkide. It lives at https://ouzx.me (the zone is on the same Cloudflare account as the Workers).

The repository is **private** and derived from **Orkide** on 2026-10-20 at Orkide `ad9a8f1` (remote `upstream`, push disabled). The shared stack, rules and commands in the workspace root's `CLAUDE.md` apply here too; this file covers what is specific to ouzx.me. Keep the monorepo layout and the `@orkide/*` package names so upstream fixes keep merging (`git fetch upstream` → merge into an integration branch → merge commit, never squash or rebase).

- **Production:** https://ouzx.me (`ouzx-me-web` with the apex as its custom domain, `ouzx-me-api` behind it), deployed from `main` through Workers Builds, with its own D1, R2, queues, dataset, Flagship app and Turnstile widget (`docs/operations.md`). Open items are in `docs/todo.md`.
- **Design:** ouzx.me keeps the Instrument skin (ADR-031): the site is a hand-built device. Orkide itself moves to a blueprint skin that ouzx.me does not take. Tokens, kit classes, motion and effects live in `packages/ui` (`DESIGN_SYSTEM.md`, `components.md`); edit `src/tokens/tokens.json` and run `pnpm --filter @orkide/ui tokens`, never the generated `tokens.css`/`tokens.ts`. Imagery is drawn in code; brand files come from `pnpm --filter @orkide/web brand` then `media` (`add-media-asset`). Light and dark themes; sound is off until switched on.
- **Content:** blog posts, portfolio projects and taxonomies, each translated per locale; RSS, Atom and JSON feeds; a live visitor count (Durable Object).
- **Site content:** the home page's words are sections the admin edits (**Site content**, ADR-030): a schema in `@orkide/validators/site`, its shipped text in `site-defaults.ts`, labels in `modules/admin/site/labels.ts`, read through `loadSite` (`modules/home/site.server.ts`) on pages tagged `site`. Interface chrome stays in Paraglide.
- **Motion:** the footer's switch sets `html.calm` (ADR-029); new motion checks `motionAllowed()` (`shared/motion/motion.ts`).
- **Admin:** `/admin`, signing in with GitHub OAuth (`GITHUB_CLIENT_*` in `apps/api/.dev.vars`) or a passkey.
- **Languages:** English is the base locale (`baseLocale: en`), Turkish under `/tr` with translated slugs.
- **Deslop:** `docs/deslop.md` lists what makes a design read as AI-made and the test for what stays. Use it only on a finished design, and only when the user asks for a deslop pass; details that carry the design's soul stay.
