# To do

```tree
Legend: ① must read
To do: the open items for ouzx.me, in order
├── ① Sign-in, email and stats secrets → the first owner through `SETUP_TOKEN` (or the GitHub OAuth app), `RESEND_API_KEY` and `ANALYTICS_API_TOKEN` ← see [[docs/operations#Pending production setup]]
└── Later upstream merges from Orkide → an integration branch as usual; a file Orkide's Blueprint redesign rewrote is ported by hand
    └── Last merged → Orkide's README round at 47d0039, 2026-12-17, after `wt/home-content` at c4b106f; with what was left out → apps/web/scripts/capture.ts
```

Open items for ouzx.me, in order. ouzx.me was copied from Orkide just before Orkide moved to a blueprint skin; it wears its own living-room skin (ADR-036). Live at https://ouzx.me since 2026-10-20.

## Sign-in, email and stats secrets

- [ ] **Sign-in, email and stats secrets:** nobody has signed in yet: the first owner signs in once with `SETUP_TOKEN` (or the GitHub OAuth app, now optional), and `RESEND_API_KEY` and `ANALYTICS_API_TOKEN` are placeholders (see `docs/operations.md`, "Pending production setup" and "First owner without GitHub").

## Later upstream merges from Orkide

- [ ] **Later upstream merges from Orkide:** Orkide's Blueprint redesign (`b63f18e`..`1cc3afa`) is recorded as merged with `git merge -s ours` and not taken. Merge `upstream/main` into an integration branch as usual; a later Orkide change to a file the redesign rewrote (pages, components, `kit.css`) conflicts against our living-room version and is ported by hand.

## Last merged

Orkide's `wt/home-content` at 69899dd (its whole round: rich-text blocks, series, Markdown import and export, the setup token, draft previews, search, drawn link previews), merged on 2026-12-02 in `wt/house` before Orkide took it into its own `main`. Who won where:

- **The house wins** every page and component: Orkide's `DocumentArticle` and `PageHeader` stay deleted, and what they gained is ported into the deck and the VCR (the drawn card, the preview path, the series, the video facade). `kit.css` and `components.md` keep ours.
- **Not taken:** `LICENSE` and `README.md`; the derive script with its `pnpm derive`, flow and ADR (Orkide's ADR-045): ouzx.me is private and already derived; Orkide's search page and header link (the API stays, `/search` moves to the blog's archive); the site sections the house never showed (`stack`, `inside`, `derive`) and their messages.
- **Messages:** ours kept, Orkide's new keys added, the search page's dropped.
- **Decisions:** Orkide's ADR-040 to 044 are ours 042 to 046, its 046 and 047 ours 047 and 048.

Merged again the same day at c4b106f: code blocks take focus (the house draws the ring), and Orkide's opt-in zoom for big screens stays off here (`scaleUp` is `false`, no `o-scale` rules in the skin; Orkide's ADR-048 is ours ADR-051). The Blueprint-only fixes that came with it (the plate's side dimension, the cut section's panel, the featured plate's link) and the home page's ADR meter are Orkide's own: the house's files stay, and the files the house deleted stay deleted.

Merged again on 2026-12-17 at 47d0039, Orkide's README round: the README's banner in `brand`, the `capture` script that photographs the live site, and the `media` step for the README's pictures. Who won where:

- **Taken:** `capture.ts`, with ouzx.me's own page list (the living room, the four rooms by their anchors, the tape library, a post, a project); the `media` step as it came; `LICENSE`, now ours too (ADR-052).
- **Ours, with Orkide's facts ported:** `brand.ts` (the banner redrawn on the papered wall), the brand-assets flow, the media brief and the design system.
- **Ours outright:** `README.md` (ADR-052) and the README's pictures, so a later merge that changes Orkide's README or pictures keeps ouzx.me's.

Merged again on 2026-12-18: Orkide's `wt/remote-import` at `9ba5165`, a fix cut from `c4b106f` so it came alone, taken whole: content import, export and `db:rerender` read Wrangler's JSON past the upload progress a `--remote --file` run prints first. Orkide's `7041b75`..`fbe5568` (the README photograph, its dependency update) are not merged yet.
