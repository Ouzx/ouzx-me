# Before a commit and a push

```tree
Legend: ① must read
Commit checks: git hooks format and lint what is staged, check the message, and keep a push from leaving without passing types and tests
├── 1. Installed → `pnpm install` runs `lefthook install`, which wires the hooks → ./lefthook.yml
├── 2. pre-commit → the staged files are fixed by Ultracite (oxlint and oxfmt, `.astro` included, no Prettier) → ./.lintstagedrc.json
│   ├── The lint rules → Ultracite's presets, with the project's own exceptions each carrying a reason → ./oxlint.config.ts
│   ├── The formatter → Oxfmt, with Tailwind class sorting read from the skin's stylesheet; the record room's copies and the tree docs are left as written → ./oxfmt.config.ts
│   └── Re-run the tests → a few autofixes change semantics (`sort-keys` on ordering objects, shared mock responses)
├── 3. commit-msg → Conventional Commits, scoped by workspace package name or `agents`, `ci`, `deps`, `docs`, `release`, `repo` → ./commitlint.config.ts
│   └── The prompt → `pnpm commit` asks the same, through cz-git
├── 4. ① pre-push → typecheck and test everything, replaying cached results; a push to `main` deploys → ./lefthook.yml
└── 5. The same checks run on CI, and a pull request lists what to confirm → .github/pull_request_template.md ← see [[docs/flows/ci-deploy]]
```

## pre-commit

`pnpm check` is `ultracite check`; `pnpm fix` is `ultracite fix`.

## The formatter

Oxfmt leaves two things alone: the record room's prototypes under `apps/web/public/records/`, copies that `apps/web/scripts/records.ts` makes and keeps byte for byte, and `docs/`, whose trees and tables its printer would rewrite.

## commit-msg

The scopes are computed from the workspace's package names, so a new package is a valid scope without edits.
