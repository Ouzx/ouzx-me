# Link previews

```tree
Legend: ① must read
Link previews: each published post and project gets a 1200×630 card of its own, drawn off the request path by a queue job with the Images binding, stored as content-addressed media and named by the page's Open Graph tags
├── 1. Queued → saving a published document queues `preview.render`; saving never waits for the drawing ← see [[docs/flows/jobs]] → apps/api/src/modules/preview/preview.service.ts#queuePreview
│   ├── On save → after the purge, for posts and projects alike → apps/api/src/modules/post/post.service.ts#update
│   ├── ① The shelf's order → a project published, unpublished, deleted, moved or featured queues every published project, since its sleeve's colours come from its place; the digest skips the unchanged → apps/api/src/modules/preview/preview.service.ts#queueShelf
│   │     apps/api/src/modules/project/project.service.ts#update
│   └── ① Swept → every cron tick claims published translations without a preview row (published by the schedule, written by SQL, saved before previews existed) and queues their documents, 25 per kind ← see [[docs/flows/scheduled]] → apps/api/src/modules/preview/preview.service.ts#sweep
│       └── Claimed → an empty row first, so a document whose drawing keeps failing is not queued on every tick → apps/api/src/modules/preview/preview.repository.ts#claimMissing
├── 2. ① Drawn as data → the card is a base image and layers of text and images over it, built from the document's inputs; a product replaces this one file to draw its own (ADR-048) → apps/api/src/modules/preview/preview.card.ts#drawCard
│   ├── Inputs → kind, locale, title, summary, category, date, reading time, the cover; ouzx.me adds the post's kind (its category's English slug), the project's logo and its colourway on the shelf; colours come from the skin's tokens → apps/api/src/modules/preview/preview.card.ts#CardInput
│   │     the shelf's order (apps/api/src/modules/preview/preview.repository.ts#shelf)
│   ├── A post → its cassette's J-card in its kind's stripe, the title written on the three ruled lines in felt-tip (Caveat Brush; three sizes, then cut), its kind and length under the rule, the year at the right; the cassette beside it
│   └── A project → its VHS sleeve in its shelf colourway, the logo centred on the sleeve's paper band (or the title's first letter), the title and the running time and year on the sleeve; beside it on the den's avocado paper, the title in Jost and the summary in Newsreader
├── 3. Skipped → the digest of the card's data is stored; an unchanged card is never drawn again → apps/api/src/modules/preview/preview.service.ts#renderPreviews
├── 4. ① Rendered → the Images binding draws the layers on the base and encodes a PNG; no renderer is bundled, and the Worker only waits → apps/api/src/modules/preview/preview.service.ts#render
│   ├── Files → the base and the fonts are the site's own files, fetched by URL from the public origin, asking for WebP, so a logo keeps its transparency (the media route answers JPEG to a request with no `Accept`) ← see [[docs/flows/brand-assets]]
│   ├── ① Subrequests → the base and the cover are fetched per translation, about 4 for a two-language document; the queue delivers at most 5 messages per invocation, so a batch stays under Workers Free's 50 → apps/api/cloudflare.config.ts
│   └── Locally → Miniflare's binding resizes and encodes but draws no layers, so a local card is the blank base
├── 5. Stored → in R2 under `media/`, named by the SHA-256 of its bytes like an upload, and a `link_preview` row per translation → packages/db/src/schema/content.ts#linkPreview
│   └── Purged → the document's tag, when a card changed; the web Worker's page cache catches up within five minutes, as after the cron ← see [[docs/flows/http-cache]]
├── 6. Read → the document's detail carries `preview`, its media URL, or `null` until it is drawn → apps/api/src/shared/documents.ts#toPreview
└── 7. Named → `og:image` and `twitter:image` point at the card, else the cover, else the section's artwork ← see [[docs/flows/seo-discovery]] → apps/web/src/shared/seo/Seo.astro
    └── Served → through the media route, as JPEG, WebP or AVIF by the crawler's `Accept` ← see [[docs/flows/media]]
```

Whole files, for a change outside the symbols the nodes name:

- `apps/api/src/modules/preview/preview.card.ts`
- `apps/api/src/modules/preview/preview.service.ts`
- `apps/api/src/modules/preview/preview.repository.ts`

## Drawn as data

A product's card keeps the signature `drawCard(input: CardInput): Card` and returns its own base path and layers. A layer is either text (`text`, `font`, `size`, `color`) or an image (`image`, `width`, `height`, `opacity`), placed by `top`/`left`/`right`/`bottom` in pixels. Paths are root-relative on the site: put the base in `apps/web/public/media/` and fonts in `apps/web/public/fonts/`. A product that needs more inputs (a logo, a colour) adds them to `CardInput` and to `inputs` in the service.

Every change to the returned data draws new cards on the next save or sweep; a changed base or font file needs a new file name, since the card holds only its path.

ouzx.me's card adds three inputs: the post's kind (`kindSlug`, its category's English slug, which picks the J-card base, so a Turkish card is on its kind's J-card too), the project's logo with its size (centred on the sleeve's band, `?w=480`) and its colourway (its place among the published projects in the den's order, 1 to 4, as on the shelf). A write that changes the shelf's order (a project's status, `featured` or `position`, a new published project, a deletion, a scheduled one published) queues every published project, and the digest leaves the cards whose colourway stayed. Titles wrap by each face's measured glyph advances (`ADVANCES`, read from the font files); Caveat Brush is served in Latin only, so a Turkish title's ş, ğ and ı fall back on the J-card (Turkish pages are not served, ADR-038). The cards were checked by drawing their layers over the bases in Chromium (Miniflare draws no layers), not yet by the Images binding itself.

## Rendered

Text is rasterized by Cloudflare with the given font (`.text()`), one layer per line: a layer's leading spaces are trimmed with its empty edges, so parts of a line are placed side by side by their measured widths. Billing is per unique transformation, and an unchanged card is never sent again.

## Subrequests

Workers Free allows 50 subrequests per invocation, and a queue batch is one invocation. A card fetches its base and, when the document has an image cover, the cover, from the public origin: about 2 per translation, so 4 for a document in two languages. The fonts are fetched by the Images service, and R2, D1 and the cache purge count toward Cloudflare's separate, larger limit. `max_batch_size` is therefore 5 rather than 10: 20 fetches for five two-language documents, room for a third language, and a contact notification in the same batch adds one. The cost is more, smaller invocations when the sweep queues a backlog, which the queue runs in parallel. A product with many languages lowers it further, or moves to Workers Paid (1,000).

## Swept

`pnpm --filter @orkide/api db:previews --local` (or `--remote`) deletes every row, so the next ticks draw every card again: run it after changing the card. Locally, fire a tick with `curl "http://localhost:<api port>/cdn-cgi/handler/scheduled"`.

## Stored

Old cards stay in R2 when a title changes or a document is deleted; their keys are digests, small and unlinked. Cards with identical bytes share one object.
