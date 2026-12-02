# Search, feeds and agents

```tree
Legend: ① must read
Discovery: the same published content is offered to search engines, feed readers and AI agents, in English only (ADR-038): the house, every post and every project
├── 1. Tags on each page → title, canonical, `hreflang` (English and `x-default`), the feed, Open Graph and structured data → apps/web/src/shared/seo/Seo.astro
│   ├── Structured data → one JSON-LD graph per page: the site and the owner, then the post or project and its breadcrumbs → apps/web/src/shared/seo/json-ld.ts#graph
│   ├── The owner → the one identity the schema, the feeds, the footer and the living room read → apps/web/src/shared/site.ts#owner
│   ├── Languages → only the served one is an alternate; a document's Turkish translation is left out → apps/web/src/shared/lib/i18n.ts#documentAlternates
│   └── Link previews → a document's drawn card, else its cover, else the section's artwork, in `og:image` and `twitter:image` ← see [[docs/flows/link-previews]], [[docs/flows/brand-assets]]
├── 2. Sitemap → the home page, the tape library, the privacy page and every post and project → apps/web/src/modules/discovery/sitemap.ts#buildSitemap
│   ├── The inventory → everything published in the served language, following the cursor to the end → apps/web/src/modules/discovery/discovery.data.ts#inventory
│   └── The route → `apps/web/src/pages/sitemap.xml.ts`
├── 3. Feeds → the latest 20 posts, with full content, linking to the study → apps/web/src/modules/discovery/feed.ts#buildFeed
│   ├── RSS → apps/web/src/pages/rss.xml.ts
│   ├── Atom → apps/web/src/pages/atom.xml.ts
│   ├── JSON Feed → apps/web/src/pages/feed.json.ts
│   └── An old feed address under `/en` or `/tr` → moved for good to the same file at the root ← see [[docs/request]]
├── 4. Robots → every crawler is welcome, with Content Signals saying search, AI answers and AI training are allowed; the API and the admin are kept out → apps/web/src/pages/robots.txt.ts
├── 5. For agents → Markdown versions of the content
│   ├── `llms.txt` → what the site is, then every post and project as a link to its Markdown → apps/web/src/modules/discovery/llms.ts#buildLlmsTxt
│   ├── The route → apps/web/src/pages/llms.txt.ts
│   ├── `llms-full.txt` → every post's and project's full Markdown → apps/web/src/pages/llms-full.txt.ts
│   └── A document's `.md` → `<url>.md`, or `Accept: text/markdown` on the page's URL, answers a self-contained Markdown file → apps/web/src/shared/lib/markdown.ts#markdownResponse
│       ├── Negotiated → the middleware rewrites the request when Markdown is preferred over HTML → apps/web/src/shared/lib/markdown.ts#markdownAlternate ← see [[docs/request]]
│       └── Told apart → the slug param, with its `.md` suffix → apps/web/src/shared/lib/markdown.ts#parseDocumentParam
└── 6. ① Cached → each under the tags of the content it lists ← see [[docs/flows/http-cache]]
```

Whole files, for a change outside the symbols the nodes name:

- `apps/web/src/shared/seo/json-ld.ts`
- `apps/web/src/shared/site.ts`
- `apps/web/src/modules/discovery/sitemap.ts`
- `apps/web/src/modules/discovery/discovery.data.ts`
- `apps/web/src/modules/discovery/feed.ts`
- `apps/web/src/modules/discovery/llms.ts`
- `apps/web/src/shared/lib/markdown.ts`

## Structured data

The home page's graph holds the site and the owner only; a post adds a `BlogPosting`, a project a `CreativeWork`, each with breadcrumbs from the home page to it. The tape library's pages carry breadcrumbs too: the home page, the library, then the kind or the label.

## Sitemap

The home page, the tape library (`/blog`) and the privacy page are the pages that aren't documents; the library's kind and label pages are its own racks narrowed, so they are left out. The portfolio's and the contact's old list pages are rooms on the home page. Translations of a document are grouped by id so each URL lists its siblings; with English alone served, each lists only itself.

## Feeds

The feed keeps the blog's old address as its id, so subscriptions carry on; its link is the study on the home page (`/#writing`). Every page's head links the RSS feed.

## Robots

The API and the admin are disallowed, except the media files, the API reference and its OpenAPI document. The sitemap's address closes the file.

## For agents

The Markdown response sends the canonical HTML URL in a `Link` header, `Vary: Accept` and `X-Robots-Tag: noindex`, so it never competes with the page in search. The documents' Markdown is derived on save ([[docs/flows/rich-text]]). `llms.txt` also names `llms-full.txt` and the API's OpenAPI document.

## Cached

The feeds are cached under `posts`; the sitemap and both `llms` files under `posts` and `projects`; `robots.txt` under no tag, since nothing changes it but a deploy.
