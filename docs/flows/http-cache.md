# The HTTP cache and its purge

```tree
Legend: ① must read
① HTTP cache: nothing is stored unless a route says so; shared responses carry tags, and every write purges the tags it touched in both Workers
├── 1. Default → every API response is `private, no-store` until a handler marks it otherwise → apps/api/src/core/cache.ts#noStoreByDefault
├── 2. Opted in → a reader route that is identical for every visitor says so with its tags ← see [[docs/flows/reading-content]] → apps/api/src/core/cache.ts#shareable
│   ├── Tags → `posts`, `projects`, `site`, `taxonomy` → apps/api/src/client.ts#CacheTag
│   ├── A response tags the data it shows → a post carries `projects` too, for the projects it references (ADR-041) → apps/api/src/modules/post/post.routes.ts
│   ├── Lifetime → a minute in the browser, a day in the shared cache, refreshed in the background
│   ├── A failed response → never marked shareable
│   └── No explicit `?locale=` → private, because a negotiated language makes it visitor-specific
│         the web app's renders always send `?locale=en`, so their reads are shared
├── 3. Pages → a rendered page is cached by the web Worker the same way, under the tags of the data it shows → apps/web/src/shared/lib/cache.ts#cachePage
│   ├── Lifetime → 5 minutes fresh, a day stale while revalidating; five minutes is the cadence of the publishing cron, which cannot purge this cache
│   │     every deploy starts a fresh cache
│   ├── Tags per page → the house tour under `posts`, `projects` and `site`; a post and a project each under `posts` and `projects`, since each shows the other (ADR-041); the tape library and its racks under `posts` and `taxonomy` ← see [[docs/house]] → apps/web/src/pages/index.astro
│   │     the feeds under `posts`; the sitemap and the files for agents under `posts` and `projects`; robots.txt under none
│   ├── A document's Markdown → served at the same URL to a client that asks for it, so the page varies on `accept` → apps/web/src/shared/lib/markdown.ts#markdownResponse
│   ├── Redirects → the middleware's moves are cached for a day with no tag; `/en` and the old lists depend on the URL alone, a Turkish document's move on its English alternate, which no write purges → apps/web/src/middleware.ts#onRequest
│   │     `/en/...`, a Turkish address, the old lists ← see [[docs/request]]
│   ├── The workers.dev move → never cached: the cache keys by path alone, so a cached redirect would loop the domain → apps/web/src/worker.ts
│   ├── A page is a pure function of its URL → no cookies or per-visitor data in the HTML; preferences live in the browser ← see [[docs/flows/pages]]
│   ├── ① A preview → `?preview=` skips `cachePage` and answers `private, no-store`, `noindex`; the cache keys on the query string, so it never stands in for the published page (ADR-046) ← see [[docs/publishing#Previewed]] → apps/web/src/shared/lib/cache.ts#previewPage
│   └── Provider → Astro's route cache over Workers Cache → apps/web/astro.config.ts
├── 4. A write → the service calls `purge` with the tags or paths it changed ← see [[docs/publishing]] → apps/api/src/core/cache.ts#purge
│   ├── The API's own cache → purged in every data center; a failure throws, so a write never reports success over a stale cache
│   ├── The web Worker's cache → the response carries the targets in a header → apps/api/src/client.ts#PURGE_TAGS_HEADER
│   └── No tag → a media file is cached for a year as `immutable`; a deleted one is purged by its path prefix ← see [[docs/flows/media]] → apps/api/src/client.ts#purgeOptions
├── 5. The web Worker → on the way back to the browser it reads and removes the header, and purges its own copies in the background (`waitUntil`), unchecked → apps/web/src/worker.ts
│   └── Why → Workers Cache is scoped per Worker, so the API cannot purge the pages
├── 6. Who writes → posts and projects, taxonomy (also posts and projects), media (posts, projects, and the file), site ← see [[docs/flows/site-content]]
└── 7. Rate limits → a server render whose URL the visitor chose counts against that visitor, the rest do not ← see [[docs/request]]
    ├── Forwarding → the visitor's IP is copied onto the forwarded request, never invented → apps/web/src/shared/lib/forward.ts#forwardToApi
    └── A render for a visitor's slug → apps/web/src/shared/lib/forward.ts#asVisitor
```

Whole files, for a change outside the symbols the nodes name:

- `apps/api/src/core/cache.ts`
- `apps/api/src/client.ts`
- `apps/web/src/shared/lib/cache.ts`
- `apps/web/src/shared/lib/forward.ts`
- `apps/web/src/worker.ts`

## Opted in

The shared header is `public, max-age=60, s-maxage=86400, stale-while-revalidate=604800`. Cookies are not part of the cache key, so opting in is reserved for responses that are identical for every visitor. Tags go in `Cache-Tag`.

## A write

The local runtime (Miniflare) does not emulate Workers Cache, so there is nothing to purge there; the header is still set.

A media file's name is the hash of its bytes, so it never changes and carries no tag. A whole-file read stays a cacheable 200, so Workers Cache serves the radio's byte ranges from it; only a request for a range gets a 206 ([[docs/radio]]).

## Who writes

| Write | Purges |
| --- | --- |
| Post | `posts` |
| Project | `projects` |
| Category or tag | `taxonomy`, `posts`, `projects` |
| Media alt text or caption | `posts`, `projects` |
| Media delete | `posts`, `projects` and the file's path |
| Site section saved or reset | `site` |
| The cron, when it published something | `posts` or `projects` |
