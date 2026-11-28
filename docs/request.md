# A request, web to API

```text
A request, web to API: the browser talks to one origin; the web Worker renders pages with Astro and forwards /api to the API Worker over a Service Binding (apps/web/src/worker.ts, apps/api/src/app.ts)
├── 1. the web Worker → Hono in front of Astro → apps/web/src/worker.ts
│   ├── its workers.dev address → moved for good to the site, never cached → apps/web/src/shared/site.ts#onSite
│   ├── /api/* → through the API binding, the visitor's IP kept → apps/web/src/shared/lib/forward.ts#forwardToApi
│   │   └── the answer names the cache tags a write touched → this Worker's pages under them purged
│   └── a page → secure headers, no trailing slash, then Astro
├── 2. the middleware → apps/web/src/middleware.ts#onRequest
│   ├── /en/... → moved to the same path without it, a shared-cached 301
│   ├── a Turkish address → moved to its English page, found through the document's alternates
│   ├── the old lists (/portfolio, /blog/tag/x, /contact) → moved to their room on the home page
│   ├── `Accept: text/markdown` on a document → its Markdown variant → apps/web/src/shared/lib/markdown.ts#markdownAlternate
│   └── anything else → the page, rendered from its path alone
├── 3. the page → a pure function of its URL, edge-cached under its tags → apps/web/src/shared/lib/cache.ts#cachePage
│     fresh for 5 minutes, then served stale while it revalidates, for a day; a deploy starts a fresh cache
│   └── its data → the typed client over the binding, through the API's own cache → apps/web/src/shared/lib/api.ts#api
│         a slug or a cursor from the visitor carries their IP, so it counts against their limit (apps/web/src/shared/lib/forward.ts#asVisitor)
└── 4. the API Worker → Hono under /api → apps/api/src/app.ts
    ├── every request → an id, timing, a logger, the locale; secure headers, CSRF and a body limit → apps/api/src/core/middleware/context.ts#requestContext
    │     apps/api/src/core/middleware/security.ts#security
    ├── a rate limit per IP and scope → 429, retry after 60 s → apps/api/src/core/middleware/rate-limit.ts#rateLimit
    │     no IP (the web Worker's own renders) or local development → not counted
    ├── the session, then the module's route → apps/api/src/core/middleware/auth.ts#session
    ├── the cache → private, no-store unless a route opts in → apps/api/src/core/cache.ts#noStoreByDefault
    │   └── a reader's route → shared-cached under its tag, when the locale is in the URL → apps/api/src/core/cache.ts#shareable
    └── a failure → an RFC 9457 problem → apps/api/src/core/errors.ts#onError
```

## the web Worker

Workers Cache is per Worker, so the API can't purge the rendered pages itself: a write reports the tags it purged in a header, and the web Worker purges its own copies before the answer goes on to the browser ([[docs/publishing#the caches purged]]). The header never reaches the browser.

## the middleware

Turkish stays in the content and the messages but is not served (ADR-038). The redirects depend on the URL alone, so they are shared-cached like the pages.

## the cache

| Response | `cache-control` |
| --- | --- |
| Anything by default | `private, no-store` |
| A reader's route with `locale` in the query | `public, max-age=60, s-maxage=86400, stale-while-revalidate=604800`, and a `cache-tag` |
| The same route with a negotiated locale | `private, no-store`: the cookie isn't in the cache key |
