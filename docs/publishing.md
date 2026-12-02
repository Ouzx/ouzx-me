# Publishing a post or a project

```tree
Legend: ① must read
Publishing: the owner writes a post or a project in the admin; the API renders it, stores it in one batch and purges what showed the old one; readers find it in the study or the den (apps/api/src/modules/post/post.service.ts, apps/api/src/modules/project/project.service.ts)
├── 1. The editor → each language's title, slug, summary and rich text, a cover and tags, a status and a schedule ← see [[docs/flows/admin]] → apps/web/src/modules/admin/components/document-form.tsx#DocumentForm
│   ├── A post → also a category → apps/web/src/modules/admin/posts/post-editor-page.tsx#PostEditor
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
│   └── The tag reported back, so the web Worker purges its pages ← see [[docs/request#The web Worker]]
├── 6. Scheduled → the cron publishes what came due, every five minutes ← see [[docs/flows/scheduled]] → apps/api/src/scheduled.ts#scheduled
│     apps/api/src/modules/post/post.service.ts#publishDue; the cron can't purge the web Worker's pages, which catch up within their 5 fresh minutes
├── 7. Deleted → the row goes, its translations and tag links cascade, the cache is purged → apps/api/src/modules/post/post.service.ts#remove
│     a project the same way (apps/api/src/modules/project/project.service.ts#remove)
└── 8. Read
    ├── A post → `apps/web/src/pages/blog/[slug].astro`
    │   ├── The post by its slug → apps/web/src/modules/blog/blog.data.ts#getPost
    │   │   └── None → the off-air 404 ← see [[docs/offair]]
    │   ├── .md, or `Accept: text/markdown` → the Markdown, with where it came from → apps/web/src/shared/lib/markdown.ts#markdownResponse
    │   └── The page → its cassette in the deck, the post on a sheet beside it, each H2 a track → apps/web/src/modules/blog/tracks.ts#sideA
    │         apps/web/src/modules/blog/PostPage.astro; the study on the home page lists it ← see [[docs/house#The study]]
    │       ├── The project it is about → its tape from the den among the facts (sleeve and colourway from its place on the shelf), a link to its page; none, nothing → apps/web/src/modules/blog/PostPage.astro
    │       └── The deck → plays from the moment the page opens, while motion is allowed, a side in 20 seconds whatever the post's length, and auto-reverses at either end of the side; the scroll never moves it → apps/web/src/modules/blog/Deck.astro
    └── A project → its tape, played in the VCR in the den ← see [[docs/vcr]]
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
