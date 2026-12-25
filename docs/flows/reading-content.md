# Reading published content

```tree
Reading: a page asks the API for published documents in English, the one language served, and gets an answer every visitor shares, cached until a write purges it
├── 1. Asked → the web Worker renders a page and calls the API over the Service Binding, with `?locale=en` ← see [[docs/flows/pages]] → apps/web/src/shared/lib/api.ts#api
│   ├── Posts → a page of them, newest first; a project's page asks for the posts about it the same way → apps/web/src/modules/blog/blog.data.ts#listPosts
│   │     the house tour asks for 50, the API's largest page; a post's page for the latest 3; the feeds for 20
│   ├── Every post → the tape library, the sitemap and the files for agents follow the cursor to the end → apps/web/src/modules/blog/blog.data.ts#allPosts
│   ├── One → a post or project by its slug in this language, `undefined` on a 404; with a preview token, the saved document it opens ← see [[docs/publishing#Previewed]] → apps/web/src/modules/blog/blog.data.ts#getPost
│   ├── Projects → the whole portfolio, featured and hand-ordered first, for the den and a project's page → apps/web/src/modules/portfolio/portfolio.data.ts#listProjects
│   ├── A project by slug → apps/web/src/modules/portfolio/portfolio.data.ts#getProject
│   └── A Turkish address → the one read in Turkish: the document by its Turkish slug, for its English alternate ← see [[docs/request]] → apps/web/src/middleware.ts#onRequest
├── 2. Routed → `GET /api/posts`, `/api/posts/{slug}`, `/api/projects`, `/api/projects/{slug}`, shared-cacheable under a tag ← see [[docs/flows/http-cache]]
│   ├── Posts → apps/api/src/modules/post/post.routes.ts#postRoutes
│   └── Projects → apps/api/src/modules/project/project.routes.ts#projectRoutes
├── 3. Queried → only published documents that have a translation in the asked language, newest first
│   ├── Order → publication date then id, both descending, so no two rows tie → apps/api/src/modules/post/post.repository.ts#listPublished
│   ├── Page → one more row than asked tells whether another page exists, with no COUNT → apps/api/src/shared/cursor.ts#paginate
│   ├── Cursor → an opaque URL-safe token of the last row's date and id; a bad one is a 400 → apps/api/src/shared/cursor.ts#decodeCursor
│   ├── One document → its body is read in the same round trip, and a post's projects and series with it; a preview reads by id at any status through the same query → apps/api/src/modules/post/post.repository.ts#findDetail
│   ├── About a project → `?project=` keeps the posts that reference that published project, by its slug in this language (ADR-041, ADR-054)
│   └── Projects → featured first, then by hand, then newest; cover, logo and tags in the same query → apps/api/src/modules/project/project.repository.ts#listPublished
├── 4. Shaped → one translation is picked; a document without one is not served in that language
│   ├── Translation → apps/api/src/shared/documents.ts#pickTranslation
│   │     a document written only in Turkish is never shown: it has no English page
│   ├── Alternates → every language it exists in → apps/api/src/shared/documents.ts#toAlternates
│   │     the pages keep only English ones for `hreflang` (apps/web/src/shared/lib/i18n.ts#documentAlternates); the middleware follows a Turkish one to English
│   ├── Terms and media → in the same language; a media URL points at the media route → apps/api/src/shared/documents.ts#toMedia
│   ├── A post's projects → a card each (slug, title, summary, cover, logo), the ones published in this language, in the portfolio's order → apps/api/src/modules/post/post.service.ts#getDetail
│   ├── A post's series → its slug and title, the post's place and every published part in this language, numbered in reading order, else `null` (ADR-043) → apps/api/src/modules/post/post.service.ts#toSeries
│   └── The service → apps/api/src/modules/post/post.service.ts#listPublished
├── 5. Only with an explicit language → a request with `?locale=` is shared-cacheable; one that leaves it to negotiation stays private ← see [[docs/flows/i18n]] → apps/api/src/core/cache.ts#shareable
│     every read above sends one, so all of them are shared
└── 6. Answered → a page of summaries and the next cursor, or one document's detail with its HTML and Markdown ← see [[docs/flows/types-contract]]
```

Whole files, for a change outside the symbols the nodes name:

- `apps/web/src/shared/lib/api.ts`
- `apps/web/src/modules/blog/blog.data.ts`
- `apps/web/src/modules/portfolio/portfolio.data.ts`
- `apps/web/src/modules/discovery/discovery.data.ts`
- `apps/api/src/modules/post/post.routes.ts`
- `apps/api/src/modules/project/project.routes.ts`
- `apps/api/src/modules/post/post.repository.ts`
- `apps/api/src/shared/cursor.ts`
- `apps/api/src/modules/project/project.repository.ts`
- `apps/api/src/shared/documents.ts`
- `apps/api/src/modules/post/post.service.ts`
- `apps/api/src/core/cache.ts`

## Asked

Calls whose URL the visitor chose (a document's slug, the middleware's Turkish slug) carry the visitor's IP, so they count against that visitor's rate limit, and a post's page sends its latest posts the same way; calls with fixed URLs (the house tour, the feeds, the sitemap) do not ([[docs/flows/http-cache]]). `orNotFound` turns a 404 into `undefined` and rethrows anything else.

## Queried

Localized terms and media are loaded in the requested language only (`localized(locale)` in each repository). Listing queries omit the heavy columns (`content`, `html`, `markdown`).
