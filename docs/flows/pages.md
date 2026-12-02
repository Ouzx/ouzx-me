# The public pages

```tree
Legend: ① must read
Pages: every public page is a room of the house or a piece played in one, rendered from API data through one layout and cached as a pure function of its URL (ADR-036)
├── 1. The layout → the document head, the pre-paint theme and transition scripts, six fonts, the SEO tags, the masthead, the garden and the scripts every page runs ← see [[docs/flows/skin]] → apps/web/src/shared/layouts/BaseLayout.astro
│   ├── The masthead → the station mark, the rooms and the radio; on a post's or a project's page its room is marked → apps/web/src/shared/components/SiteHeader.astro
│   │     the radio ← see [[docs/radio]]
│   ├── The garden → every page's footer: the message pad, the switches, the profiles, the feeds and the files for agents ← see [[docs/contact]] → apps/web/src/shared/components/SiteFooter.astro
│   ├── The SEO tags → title, description, alternates, link preview, JSON-LD ← see [[docs/flows/seo-discovery]] → apps/web/src/shared/seo/Seo.astro
│   ├── A picture from the media library → a cover or a still, sized by the API's Images pipeline ← see [[docs/flows/media]] → apps/web/src/shared/media/MediaImage.astro
│   └── Every page's scripts → the beacon, the presence socket and the router ← see [[docs/flows/analytics]], [[docs/flows/live-visitors]]
├── 2. Home → the house tour: every post, every project and the site's words in one scroll ← see [[docs/house]] → apps/web/src/pages/index.astro
├── 3. A post → its cassette in the deck; with `?preview=`, the saved draft, uncached ← see [[docs/publishing#Read]], [[docs/publishing#Previewed]] → `apps/web/src/pages/blog/[slug].astro`
├── 4. A project → its tape in the VCR; previewed the same way ← see [[docs/vcr]] → `apps/web/src/pages/portfolio/[slug].astro`
├── 5. Privacy → a quiet sheet of paper on the hall's wall, not a room: what the site keeps about a visit, every word a message; linked from the garden's copyright line ← see [[docs/flows/visitor-privacy]] → apps/web/src/pages/privacy.astro
├── 6. Not found and errors → the off-air test card ← see [[docs/offair]] → apps/web/src/pages/404.astro
├── 7. The tape library → every post on cassette, its kinds and its labels: `/blog`, `/blog/category/<slug>`, `/blog/tag/<slug>` ← see [[docs/publishing#The tape library]] → apps/web/src/pages/blog/index.astro
├── 8. The old lists → no portfolio or contact page: their addresses move to their room, and `/search` to the tape library ← see [[docs/request#The middleware]]
├── 9. ① Cached → each page declares its tags, so a write purges exactly the pages that show it ← see [[docs/flows/http-cache]] → apps/web/src/shared/lib/cache.ts#cachePage
│   ├── A pure function of its URL → no cookies or per-visitor data in the HTML; preferences live in the browser
│   └── A preview → `?preview=` calls `previewPage` instead: `private, no-store`, `noindex` ← see [[docs/publishing#Previewed]] → apps/web/src/shared/lib/cache.ts#previewPage
└── 10. Changed in place → a click on a link swaps the page's content; the masthead and its radio stay ← see [[docs/router]]
```

## The layout

The layout is the only place that loads the skin's stylesheet and the fonts (Jost and Newsreader preloaded). Its body is the set (`o-set`), and its scripts join presence, start the beacon with the page's language and load the router.

## Cached

| Page | Tags |
| --- | --- |
| Home | `posts`, `projects`, `site` |
| A post | `posts`, `projects` |
| The tape library, a kind, a label | `posts`, `taxonomy` |
| A project | `projects`, `posts` |
| RSS, Atom, JSON Feed | `posts` |
| Sitemap, `llms.txt`, `llms-full.txt` | `posts`, `projects` |
| `robots.txt` | none: shared-cached, and no write purges it |

The admin page is the exception: private and never cached ([[docs/flows/admin]]). The off-air pages call no `cachePage` ([[docs/offair]]).
