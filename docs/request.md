# A request, web to API

```tree
Legend: ① must read
① A request, web to API: the browser talks to one origin; the web Worker renders pages with Astro and forwards /api to the API Worker over a Service Binding (apps/web/src/worker.ts, apps/api/src/app.ts)
├── 1. The web Worker → Hono in front of Astro → apps/web/src/worker.ts
│   ├── Its workers.dev address → moved for good to the site, API calls included, never cached → apps/web/src/shared/site.ts#onSite
│   ├── /api/* → through the API binding, the visitor's IP kept → apps/web/src/shared/lib/forward.ts#forwardToApi
│   │   └── The answer names the cache tags a write touched → this Worker's pages under them purged ← see [[docs/flows/http-cache]]
│   ├── A page → secure headers, no trailing slash, then Astro
│   │     strict transport, frame denial, a locked-down permissions policy; the CSP is Astro's, hashed per page
│   └── Bindings → the API Service Binding, assets, the public origin and the workers.dev host → apps/web/cloudflare.config.ts
├── 2. The middleware → apps/web/src/middleware.ts#onRequest
│   ├── /en/... → moved to the same path without it, a shared-cached 301
│   ├── A Turkish address → moved to its English page, found through the document's or the kind's and the label's alternates ← see [[docs/flows/i18n]]
│   ├── The old lists (/portfolio, /contact) → moved to their room on the home page; /search → moved to the blog's tape library
│   ├── `Accept: text/markdown` on a document → its Markdown variant ← see [[docs/flows/seo-discovery]] → apps/web/src/shared/lib/markdown.ts#markdownAlternate
│   └── Anything else → the page, rendered from its path alone, its locale on `Astro.locals` → apps/web/src/env.d.ts
├── 3. The page → a pure function of its URL, edge-cached under its tags ← see [[docs/flows/pages]] → apps/web/src/shared/lib/cache.ts#cachePage
│     fresh for 5 minutes, then served stale while it revalidates, for a day; a deploy starts a fresh cache
│   ├── Its data → the typed client over the binding, through the API's own cache → apps/web/src/shared/lib/api.ts#api
│   │     a slug or a cursor from the visitor carries their IP, so it counts against their limit (apps/web/src/shared/lib/forward.ts#asVisitor)
│   ├── Not found → a missing document renders the off-air 404 ← see [[docs/offair]] → apps/web/src/shared/lib/not-found.ts#notFound
│   │     a call that may 404 resolves to nothing instead of throwing (apps/web/src/shared/lib/api.ts#orNotFound)
│   └── The strict policy → no inline `style` attributes, no `define:vars` scripts, no server-rendered React form action → apps/web/astro.config.ts
│       └── The two inline scripts → hashed into the CSP at build time: the pre-paint theme script and the page transitions → apps/web/src/shared/theme/theme-script.ts#themeScript
│             apps/web/src/shared/transitions/transition-script.ts#transitionScript
└── 4. The API Worker → Hono under /api → apps/api/src/app.ts
    ├── Arrives → only from the web Worker: the API has no workers.dev address and no preview URLs → apps/api/src/index.ts
    │     the same Worker exports the queue consumer, the cron handler and the presence Durable Object
    ├── Every request → an id, async context, Server-Timing, a logger of its own, the locale → apps/api/src/core/middleware/context.ts#requestContext
    │   └── Typed → the per-request values handlers read through `c.var`, and the bindings → apps/api/src/core/env.ts#AppEnv
    ├── The cache → private, no-store unless a route opts in ← see [[docs/flows/http-cache]] → apps/api/src/core/cache.ts#noStoreByDefault
    │   └── A reader's route → shared-cached under its tag, when the locale is in the URL → apps/api/src/core/cache.ts#shareable
    ├── Security → strict headers, an Origin check on form writes (JSON writes rely on no CORS), a 256 KB body cap → apps/api/src/core/middleware/security.ts#security
    │   └── Uploads → `/api/admin/media` takes its own, larger cap ← see [[docs/flows/media]]
    ├── ETag → every response but `/api/live/*`, whose stream must not be buffered → apps/api/src/app.ts
    ├── Sign-in → all of `/auth/*` (sign-in, sign-out, passkeys, sessions) is throttled hard and handed to Better Auth ← see [[docs/flows/auth]]
    ├── A rate limit per IP and scope → 429, retry after 60 s → apps/api/src/core/middleware/rate-limit.ts#rateLimit
    │     no IP (the web Worker's own renders) or local development → not counted
    ├── The session → the cookie cache first, D1 only on a miss → apps/api/src/core/middleware/auth.ts#session
    ├── The route → a module's router matches the path; its schema validates the input → apps/api/src/core/factory.ts#createRouter
    │   ├── Guard → `requirePermission` checks the role before the handler runs ← see [[docs/flows/auth]] → apps/api/src/core/middleware/auth.ts#requirePermission
    │   ├── Handler → the module's service, then its repository
    │   └── Modules → system, live, post, project, taxonomy, media, contact, site, stats
    ├── A failure → an RFC 9457 problem ← see [[docs/flows/errors]] → apps/api/src/core/errors.ts#onError
    ├── Logged → one access line with status and duration, at the level the status asks for ← see [[docs/flows/logging]]
    └── Described → the OpenAPI document and its reference page, built once per isolate → apps/api/src/core/openapi.ts#registerOpenApi
          what the routes promise is the contract the typed client reads ← see [[docs/flows/types-contract]]
```

Whole files, for a change outside the symbols the nodes name:

- `apps/web/src/worker.ts`
- `apps/web/src/middleware.ts`
- `apps/web/src/shared/site.ts`
- `apps/web/src/shared/lib/forward.ts`
- `apps/web/src/shared/lib/api.ts`
- `apps/web/src/shared/lib/not-found.ts`
- `apps/web/astro.config.ts`
- `apps/api/src/core/middleware/context.ts`
- `apps/api/src/core/cache.ts`
- `apps/api/src/core/env.ts`
- `apps/api/src/core/middleware/security.ts`
- `apps/api/src/core/middleware/rate-limit.ts`
- `apps/api/src/core/middleware/auth.ts`
- `apps/api/src/core/factory.ts`
- `apps/api/src/core/openapi.ts`

## The web Worker

Workers Cache is per Worker, so the API can't purge the rendered pages itself: a write reports the tags it purged in a header, and the web Worker removes the header and purges its own copies in the background (`waitUntil`), unchecked: a failed page purge is silent, and those pages catch up within their 5 fresh minutes ([[docs/publishing#The caches purged]]). The header never reaches the browser.

## Its workers.dev address

The workers.dev address is kept only for old links: a 301 for GET and HEAD, a 308 otherwise, never cached because Workers Cache keys by path alone and a cached redirect would loop the domain. The redirect is applied before anything else, so the API cannot be reached around the zone's WAF and rate limiting (ADR-035). The target is built on the public origin with the path set, not resolved, so `//host` stays a path.

## The middleware

Turkish stays in the content and the messages but is not served (ADR-038). Every move is a 301 cached for a day, with no cache tag. The `/en` and old-list moves depend on the URL alone. A Turkish document's move depends on its English alternate, looked up through the API (`english()`), and no write purges it: a changed English slug or a deleted document leaves the old 301 for up to a day, and a lookup that finds nothing caches a 301 to a page that will 404. A Turkish kind's or label's move (`/tr/blog/category/muhendislik`, `/tr/blog/tag/acik-kaynak`, in the sitemaps before ADR-038) looks up the Turkish taxonomy the same way and goes to the term's English rack, or to the library when the term is gone (`englishRack`).

## The strict policy

The CSP is `security.csp` in `apps/web/astro.config.ts`: scripts from the site and Turnstile only, frames from Turnstile only, no objects, `frame-ancestors 'none'`. Islands get translated strings as props so Paraglide stays off the client. The stylesheet is inlined (Astro hashes it into the CSP); fonts come from Astro's font provider. A page swapped in place adds its styles through the CSSOM, which the CSP doesn't govern ([[docs/router]]).

## Arrives

The web Worker forwards `/api/*` through the `API` Service Binding. The API Worker has neither a workers.dev address nor preview URLs, so the Service Binding is its only door (ADR-035). Locally the same two Workers run on Miniflare joined the same way ([[docs/flows/local-setup]]).

The Worker's entry (`apps/api/src/index.ts`) exports three handlers and one class: `fetch` (this flow), `queue` ([[docs/flows/jobs]]), `scheduled` ([[docs/flows/scheduled]]) and `LiveVisitors` ([[docs/flows/live-visitors]]).

## Every request

The order matters: the request id comes first (an incoming `x-request-id` is kept), then `contextStorage()` so any code can reach the request with `getContext()` (the cache purge does), then timing, the logger and the language. The language middleware reads `?locale=`, then the `PARAGLIDE_LOCALE` cookie, then Accept-Language; the web app sends `?locale=` on its reads.

## The cache

| Response | `cache-control` |
| --- | --- |
| Anything by default | `private, no-store` |
| A reader's route with `locale` in the query | `public, max-age=60, s-maxage=86400, stale-while-revalidate=604800`, and a `cache-tag` |
| The same route with a negotiated locale | `private, no-store`: the cookie isn't in the cache key |

## Security

| Layer | What it does |
| --- | --- |
| Secure headers | A CSP that denies everything (the API's one HTML page, the Scalar reference at `/api/docs`, has its scripts blocked by it and renders blank), `frame-ancestors 'none'`, HSTS, same-site resource policy |
| CSRF | A form-type write (urlencoded, multipart, plain text) must carry the site's own `Origin` (`BETTER_AUTH_URL`) or `Sec-Fetch-Site: same-origin`; a JSON write (the admin's writes, `/api/contact`, `/api/track`) is not checked, and is safe only because the API sends no CORS headers, so a cross-site JSON request fails its preflight. Adding CORS needs a CSRF review |
| Body limit | `DEFAULT_BODY_LIMIT_BYTES` (256 KB) except the upload path, which sets its own |

## A rate limit per IP and scope

`rateLimit(binding, scope)` keys a Workers Rate Limiting binding by client IP and scope. Two bindings exist (`apps/api/cloudflare.config.ts`): `RATE_LIMIT_API`, 120 a minute for all traffic, and `RATE_LIMIT_STRICT`, 10 a minute for all of `/api/auth/*` (sign-in, sign-out, passkeys, sessions), uploads and the message pad.

| Request | Counted? |
| --- | --- |
| A visitor's, with `cf-connecting-ip` | Yes |
| The web Worker's own render, with no IP | No: counting them would pool every render under one key |
| A render whose URL the visitor chose (a slug, a cursor) | Yes: the web Worker passes the visitor's IP (`asVisitor`) |
| Local development (`ENVIRONMENT=development`) | No: the dev server, the e2e suite and Lighthouse share one IP |

The limits are soft: the binding is approximate (`docs/operations.md`).

## The route

A module owns its routes, its service and its repository, each in a file of its own under `apps/api/src/modules`. Routes are `createRoute` objects, so one declaration gives the validation, the handler's types, the OpenAPI entry and the typed client. `idParams`, `slugParams`, `localeQuery`, `json` and `problems` are the shared pieces (`apps/api/src/core/responses.ts`). A route that fails validation answers one `validation_failed` problem.

## Modules

| Module | Flow |
| --- | --- |
| system (`/health`, `/flags`) | [[docs/flows/feature-flags]] |
| live | [[docs/flows/live-visitors]] |
| post, project | [[docs/publishing]], [[docs/flows/reading-content]] |
| taxonomy | [[docs/flows/taxonomy]] |
| media | [[docs/flows/media]] |
| contact | [[docs/contact]] |
| site | [[docs/flows/site-content]] |
| stats | [[docs/flows/analytics]] |

## Described

`registerOpenApi` serves the OpenAPI document (`openapi.json` under `/api`; it is generated once per isolate; only its `servers` entry follows the request) and a Scalar reference at `/api/docs`, titled "ouzx.me API". It registers the session cookie as the `session` security scheme, and names the recursive rich-text node so the generator emits a `$ref` instead of expanding it forever. The garden's pavement links the reference for agents.
