# Publishing a post or a project

```tree
Legend: ① must read
Publishing: the owner writes a post or a project in the admin; the API renders it, stores it in one batch and purges what showed the old one; readers find it in the study or the den (apps/api/src/modules/post/post.service.ts, apps/api/src/modules/project/project.service.ts)
├── 1. The editor → each language's title, slug, summary and rich text, a cover and tags, a status and a schedule ← see [[docs/flows/admin]] → apps/web/src/modules/admin/components/document-form.tsx#DocumentForm
│   ├── A post → also a category, the projects it is about and a series with its part number → apps/web/src/modules/admin/posts/post-editor-page.tsx#PostEditor
│   ├── A project → also its dates, two links, a logo, featured and a position → apps/web/src/modules/admin/projects/project-editor-page.tsx#ProjectEditor
│   ├── A new one → starts from an empty draft in one language → apps/web/src/modules/admin/components/document-form.tsx#newDraft
│   └── Save → a new document is created, one that exists replaced; a field the API refuses → its message beside it
├── 2. ① The route → `POST /api/admin/posts` creates, `PUT /api/admin/posts/{id}` replaces; a permission for each write, and one more to publish or schedule → apps/api/src/modules/post/post.routes.ts#postRoutes
│     owners and editors publish, viewers only read (apps/api/src/core/middleware/auth.ts#assertPermission)
│   └── Projects → the same rules under `/api/admin/projects` → apps/api/src/modules/project/project.routes.ts#projectRoutes
├── 3. Validated → one translation per locale at least, no locale twice, slugs and lengths in range, a schedule needs a date → packages/validators/src/content.ts#postInputSchema
│     a project by its own schema, its links https only (packages/validators/src/content.ts#projectInputSchema)
├── 4. The write → apps/api/src/modules/post/post.service.ts#update
│     a new post the same way (apps/api/src/modules/post/post.service.ts#create); a project's in apps/api/src/modules/project/project.service.ts#update
│   ├── Each translation rendered once: HTML, Markdown, reading time ← see [[docs/flows/rich-text]] → apps/api/src/shared/documents.ts#renderTranslations
│   │   └── A node the renderer doesn't know → 422 on that translation's content
│   ├── Its status → published, keeping its first date; scheduled; or a draft → apps/api/src/shared/documents.ts#toPublication
│   │     publishing and scheduling ask for the separate permission (apps/api/src/shared/documents.ts#isPublishing)
│   ├── ① One D1 batch → the document, its translations and its tags together → apps/api/src/modules/post/post.repository.ts#update
│   │   ├── Created the same way → apps/api/src/modules/post/post.repository.ts#create
│   │   ├── A project → the same shape, with its own columns → apps/api/src/modules/project/project.repository.ts#create
│   │   └── A taken slug → a UNIQUE violation answers `conflict` ← see [[docs/flows/errors]]
│   └── Read back → the saved record returns, so the editor shows what the server stored → apps/api/src/modules/post/post.service.ts#getById
├── 5. ① The caches purged → the posts tag, or projects → apps/api/src/core/cache.ts#purge
│   ├── The API's answers under it, in every data center
│   ├── The tag reported back, so the web Worker purges its pages ← see [[docs/request#The web Worker]]
│   └── Then queued → a published document's link preview is drawn by a job, never on the request ← see [[docs/flows/link-previews]] → apps/api/src/modules/preview/preview.service.ts#queuePreview
├── 6. Scheduled → the cron publishes what came due, every five minutes ← see [[docs/flows/scheduled]] → apps/api/src/scheduled.ts#scheduled
│     apps/api/src/modules/post/post.service.ts#publishDue; the cron can't purge the web Worker's pages, which catch up within their 5 fresh minutes
├── 7. Deleted → the row goes, its translations and tag links cascade, the cache is purged → apps/api/src/modules/post/post.service.ts#remove
│     a project the same way (apps/api/src/modules/project/project.service.ts#remove)
├── 8. ① Previewed → the editor's Preview opens the saved document's real page through a ten-minute token, never cached (ADR-046) ← see [[docs/security]]
│   ├── The button → for a saved translation; it opens the tab first, then asks for the token → apps/web/src/modules/admin/components/document-form.tsx#openPreview
│   ├── Minted → `POST /api/admin/posts/{id}/preview` with a locale, for those who may `update`; the same for projects → apps/api/src/modules/post/post.routes.ts#postRoutes
│   ├── The token → one kind, one id, one locale and an expiry, signed with HMAC-SHA256 under a key derived from the auth secret → apps/api/src/shared/preview.ts#signPreview
│   ├── Checked → a bad signature, another kind or an expired token is a 404 → apps/api/src/shared/preview.ts#verifyPreview
│   ├── Read → `GET /api/preview/posts` with the token in a header, through the published page's own query by id, at any status ← see [[docs/flows/reading-content]] → apps/api/src/modules/post/post.service.ts#getDetail
│   └── Shown → the public page itself, with `?preview=`: the deck or the VCR as for readers; it skips `cachePage` and answers `private, no-store`, `noindex` ← see [[docs/flows/pages]] → apps/web/src/shared/lib/cache.ts#previewPage
└── 9. Read
    ├── A post → `apps/web/src/pages/blog/[slug].astro`
    │   ├── The post by its slug → apps/web/src/modules/blog/blog.data.ts#getPost
    │   │   └── None → the off-air 404 ← see [[docs/offair]]
    │   ├── .md, or `Accept: text/markdown` → the Markdown, with where it came from → apps/web/src/shared/lib/markdown.ts#markdownResponse
    │   └── The page → its cassette in the deck, the post on a sheet beside it, each H2 a track → apps/web/src/modules/blog/tracks.ts#sideA
    │         apps/web/src/modules/blog/PostPage.astro; the study on the home page lists it ← see [[docs/house#The study]]
    │       ├── The projects it is about → their tapes from the den among the facts (sleeve and colourway from each one's place on the shelf), each a link to its page; none, nothing → apps/web/src/modules/blog/PostPage.astro
    │       ├── Its kind and its labels → the manila tab and the label-maker tags among the facts, each a link to its rack in the tape library
    │       ├── A part of a series → its box set among the facts, the parts' cases in a slipcase, the one playing drawn out, each a link; the deck's strip says `SIDE 2 OF 4`, and the next side leads the end of this one (ADR-043)
    │       ├── Its body's blocks → tables, callouts, folded sections, footnotes and videos in the house's look; a video loads its player only when pressed ← see [[docs/flows/rich-text#Orkide's blocks]] → apps/web/src/shared/media/embed.ts
    │       └── The deck → plays from the moment the page opens, while motion is allowed, a side in 20 seconds whatever the post's length, and auto-reverses at either end of the side; the scroll never moves it → apps/web/src/modules/blog/Deck.astro
    ├── A project → its tape, played in the VCR in the den ← see [[docs/vcr]]
    └── ① The tape library → every post on cassette at `/blog`, a shelf a year; its kinds and its labels narrow it → apps/web/src/modules/blog/Archive.astro
        ├── Every post → the API's pages followed to the end, so nothing is capped → apps/web/src/modules/blog/blog.data.ts#allPosts
        ├── A kind → `/blog/category/<slug>`; one that is gone moves to the library (301, cached under `taxonomy`) → `apps/web/src/pages/blog/category/[slug].astro`
        ├── A label → `/blog/tag/<slug>`, the same → `apps/web/src/pages/blog/tag/[slug].astro`
        └── An old Turkish kind or label → `/tr/blog/category/<Turkish slug>` moves to the same term's English rack, through its alternates ← see [[docs/request#The middleware]] → apps/web/src/modules/blog/terms.ts#englishRack
```

Whole files, for a change outside the symbols the nodes name:

- `apps/web/src/modules/admin/components/document-form.tsx`
- `apps/api/src/modules/post/post.routes.ts`
- `apps/api/src/modules/project/project.routes.ts`
- `packages/validators/src/content.ts`
- `apps/api/src/shared/documents.ts`
- `apps/api/src/modules/post/post.repository.ts`
- `apps/api/src/modules/project/project.repository.ts`
- `apps/api/src/modules/post/post.service.ts`
- `apps/api/src/modules/project/project.service.ts`

## The route

| Write | Needs |
| --- | --- |
| Create | `post: create`, and `post: publish` when its status is published or scheduled |
| Replace | `post: update`, and `post: publish` likewise |
| Delete | `post: delete` (owners only) |

Projects ask for the same actions on `project`.

## Validated

| Rule | Where |
| --- | --- |
| Each locale at most once, one at least | `uniqueLocales`, `.min(1)` on the translations |
| Title 140, summary 300, SEO title 70, SEO description 160 characters | `TEXT_MAX` in `packages/validators/src/limits.ts` |
| Slug: lowercase letters, digits and single dashes | `slugSchema` |
| At most 20 tags | `tagIds` |
| Scheduled needs a date | `scheduleRefinement` |
| Project links must be https | `repositoryUrl`, `websiteUrl` |

## One D1 batch

D1 has no interactive transactions, so a write that spans tables is a `db.batch([...])`, D1's atomic unit. A document's statuses are `draft`, `scheduled`, `published` and `archived` (`packages/db/src/schema/content.ts`).

A project also keeps `featured`, `position`, `startedAt`, `completedAt`, two links and a logo, and has no category. The portfolio is small and curated, so readers get one ordered list ([[docs/flows/reading-content]]).

## The caches purged

`purge` purges the API's own responses and reports the tags on the answer; the web Worker purges the rendered pages carrying them ([[docs/request#The web Worker]]). Locally, Miniflare emulates no Workers Cache, so there is nothing to purge.

## Read

The page caches under `posts`, so any write to a post purges it. The same URL serves Markdown to a client that asks for it, so it varies on `accept`.

## The tape library

The blog's archive, back in the house's look at `/blog` (ADR-049): the study's oxblood paper behind the teak cabinet, the kinds of tape as manila dividers with their colours and counts, the labels as label-maker tags, and every post on cassette in a bay of its own, newest first, a brass plate for each year. Every page of it is a pure function of its URL, cached under `posts` and `taxonomy`. The home page's study shows the latest fifteen and opens the library with the key under its words; a post's `⏏ See the whole rack` key ends there too.

## Previewed

A preview shows the last save. Saving a published document publishes it at once, so a preview is for drafts, scheduled and archived documents, and for a translation before its document is published. The page's slug and locale must match the token's, or it answers 404; the token itself carries the id, so it cannot open another document. The site serves English only (ADR-038), so a Turkish translation has no page to preview: its `/tr/` address moves to the English page, which refuses the Turkish token with the off-air 404. Tests: `apps/api/test/preview.test.ts`.
