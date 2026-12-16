# Brand and static media

```tree
Legend: ① must read
Brand assets: the favicon, the app icons, link previews, the email banner and the README's banner are drawn from the skin, the README's pictures photographed from the live site, then turned into the files the site serves at stable URLs
├── 1. Drawn → `pnpm --filter @orkide/web brand` renders originals into `design/incoming/` (git-ignored) with Playwright's Chromium → apps/web/scripts/brand.ts
│   ├── The mark → the station mark's four letters folded into a square on the papered wall, for the favicon and the app icon
│   ├── Link previews → the television on the wall, showing the station ident, one each for the site, the blog and the portfolio
│   ├── The blank J-cards → a post's card base for each kind of tape (and one for no kind): the J-card in the kind's stripe, its ruled lines left empty, the cassette beside it, on the study's paper ← see [[docs/flows/link-previews]]
│   │     apps/web/public/media/og-jcard.png, apps/web/public/media/og-jcard-learnings.png, apps/web/public/media/og-jcard-experiments.png, apps/web/public/media/og-jcard-discoveries.png, apps/web/public/media/og-jcard-project-notes.png
│   ├── The blank sleeves → a project's card base for each of the shelf's four colourways: the sleeve with its maker's line and an empty paper band, on the den's avocado paper
│   │     apps/web/public/media/og-sleeve-1.png, apps/web/public/media/og-sleeve-2.png, apps/web/public/media/og-sleeve-3.png, apps/web/public/media/og-sleeve-4.png
│   ├── The cards' fonts → the house's own families as static TrueType, made once with fontTools from the build's downloads, not by the script ← see [[docs/flows/brand-assets#Drawn]]
│   │     apps/web/public/fonts/caveat-brush-400.ttf, apps/web/public/fonts/jost-800.ttf, apps/web/public/fonts/michroma-400.ttf, apps/web/public/fonts/newsreader-400.ttf
│   ├── The email header → the mark on the masthead
│   └── The README's banner → the mark, the owner and the hero's line on the wall, the television beside them, afternoon and evening
├── 2. Photographed → `pnpm --filter @orkide/web capture` photographs the live site's rooms and pages, afternoon and evening, for the README → apps/web/scripts/capture.ts
├── 3. Processed → `pnpm --filter @orkide/web media` turns originals into web-ready outputs, idempotently → apps/web/scripts/media.ts
│   ├── Stable URLs → link previews, the email banner and the portrait go to `public/media/`, where crawlers, email clients and structured data can reach them
│   ├── Icons → favicon, apple-touch icon and PWA icons go to `public/`
│   └── The README's pictures → `public/media/readme/` as WebP, which the README shows from the repository
├── 4. Served → by the web Worker as static assets, outside the locale routing ← see [[docs/flows/i18n]] → apps/web/wrangler.jsonc
├── 5. Used → the SEO tags pick a section's preview when a page has no image of its own, the JSON-LD names the portrait, the email layout loads its banner ← see [[docs/flows/seo-discovery]], [[docs/flows/jobs]]
│     apps/web/src/shared/seo/Seo.astro, apps/web/src/shared/seo/json-ld.ts#personNode, packages/email/src/layout.tsx
├── 6. Replaced → new artwork goes into `design/incoming/`, then the third step runs; the `add-media-asset` skill does it ← see [[docs/media-prompts]]
└── 7. The record room's records → each a design prototype copied as a single-file page into `public/records/<slug>/`, served sandboxed → apps/web/scripts/records.ts
    ├── Imported → `pnpm --filter @orkide/web records <slug> <prototype.html>`; re-running replaces the copy
    ├── Fonts → the subsets the page needs are downloaded next to the copy, so Google never sees a visitor's address
    ├── Anything else from another host → the import stops: the copy must not call out
    ├── ① Sandboxed → an opaque origin with no reach to the site's cookies, storage or API; nothing sent anywhere; out of search results → apps/web/public/_headers
    └── Listed → the records the room shows ← see [[docs/house#The record room]] → apps/web/src/modules/home/rooms/records.ts
```

Whole files, for a change outside the symbols the nodes name:

- `apps/web/scripts/brand.ts`
- `apps/web/scripts/media.ts`
- `apps/web/scripts/records.ts`

## Photographed

The script photographs the origin in `astro.config.ts` (`CAPTURE_URL` names another) in Playwright's Chromium, headless: each page in its list at 1280×800, twice as dense, once with the stored theme `light` (afternoon) and once `dark` (evening), with motion reduced and scrollbars hidden, so each picture is the house at rest, edge to edge. A room is a page with its anchor (`/#projects`, `/#writing`, `/#records`, `/#contact`). It waits for the page's load and a moment more, not for the network to idle: the garden's bot check never does. Hiding the scrollbars takes a stylesheet the site's hashed CSP would refuse, so the capture's own browser skips the CSP. Run it after the house changes, then `media`.

## Served

| File | What it is |
| --- | --- |
| `apps/web/public/favicon.svg`, `apps/web/public/favicon.ico` | the browser-tab icon |
| `apps/web/public/apple-touch-icon.png` | the home-screen icon |
| `apps/web/public/icon-192.png`, `apps/web/public/icon-512.png` | the PWA icons |
| `apps/web/public/manifest.webmanifest` | the web manifest |
| `apps/web/public/media/og-default.jpg`, `apps/web/public/media/og-blog.jpg`, `apps/web/public/media/og-portfolio.jpg` | link previews |
| `apps/web/public/media/email-header.jpg` | the email banner |
| `apps/web/public/media/og-jcard.png`, `og-jcard-learnings.png`, `og-jcard-experiments.png`, `og-jcard-discoveries.png`, `og-jcard-project-notes.png` | the blank J-cards a post's link preview is written on, by its kind ← see [[docs/flows/link-previews]] |
| `apps/web/public/media/og-sleeve-1.png` to `og-sleeve-4.png` | the blank sleeves a project's link preview is printed on, by its colourway |
| `apps/web/public/fonts/caveat-brush-400.ttf`, `jost-800.ttf`, `michroma-400.ttf`, `newsreader-400.ttf` | the house's fonts as static TrueType, which the link-preview cards are lettered in |
| `apps/web/public/media/portrait.jpg` | the owner's portrait for structured data |
| `apps/web/public/media/readme/` | the README's banner and pictures of the house, afternoon and evening |

## Drawn

Fonts come from Google Fonts, so the first step needs the network. The drawings take their colours from the tokens (`packages/ui/src/tokens/tokens.ts`). A product with its own skin edits the markup in the script, or drops its own originals into `design/incoming/` instead.

The cards' fonts are the house's own families as static TrueType, made with fontTools from the files the site's build downloads (`apps/web/.astro/fonts`): Caveat Brush (Latin only, as the build has it), Jost at weight 800, Michroma and Newsreader at weight 400, Latin and Latin Extended merged into one file each. All four are under the SIL Open Font License, named in each file. The Images binding fetches them from the site, never from Google.

## The record room's records

A record can come from any project: the owner shares the prototype's page and it is imported as is. The artifact editor's runtime (its code highlighter, its meta tags) is dropped from the copy. Check the copy's words after an import: the copies don't name the owner's city. The copies are kept byte for byte: the formatter ignores `apps/web/public/records/**` (`oxfmt.config.ts`). Font requests are CORS requests from the sandbox's opaque origin, so `public/_headers` lets the fonts folder answer any origin.
