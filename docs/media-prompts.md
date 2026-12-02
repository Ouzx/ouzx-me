# Media

```tree
Media: the few files that must live outside a page, drawn from the living room's tokens, then served at stable URLs
├── The pipeline ← see [[docs/flows/brand-assets]]
│   ├── 1. `brand` → draws the brand originals from the skin's tokens into `design/incoming/` → apps/web/scripts/brand.ts
│   └── 2. `media` → turns `design/incoming/` into the served files → apps/web/scripts/media.ts
├── The assets
│   ├── `favicon` → the browser tab → apps/web/public/favicon.svg, apps/web/public/favicon.ico
│   ├── `app-icon` → the Apple touch icon and the installable app icons → apps/web/public/apple-touch-icon.png, apps/web/public/icon-192.png, apps/web/public/icon-512.png
│   ├── `og-default` → the link preview of every page without its own → apps/web/public/media/og-default.jpg
│   ├── `og-blog` → the link preview of the blog → apps/web/public/media/og-blog.jpg
│   ├── `og-portfolio` → the link preview of the portfolio → apps/web/public/media/og-portfolio.jpg
│   ├── `og-jcard`, `og-jcard-<kind>` → the blank J-card a post's own link preview is written on → apps/web/public/media/og-jcard.png
│   ├── `og-sleeve-1` to `og-sleeve-4` → the blank sleeve a project's own link preview is printed on → apps/web/public/media/og-sleeve-1.png
│   ├── `email-header` → the transactional email banner → apps/web/public/media/email-header.jpg
│   └── `portrait` → JSON-LD `Person.image`, a photo of the owner → apps/web/public/media/portrait.jpg
└── A product with its own skin → edits the brand script, or drops its own originals with these ids into `design/incoming/` and runs `media`
```

The living room (ADR-036) draws its imagery in code: the room, the television, the tapes, the cassettes and the telephone are components, so the site ships no hand-made pictures or videos. Files exist only for what must live outside a page: the browser and app icons, link previews, the email header and the owner's portrait.

## The pipeline

**Pipeline:** `pnpm --filter @orkide/web brand` draws the brand originals from the skin's tokens into `design/incoming/` (git-ignored; Playwright's Chromium, fonts from Google Fonts). `pnpm --filter @orkide/web media` (scripts/media.ts) turns `design/incoming/` into the served files. The `add-media-asset` skill describes adding one.

## The assets

| id | size | drawn as | used for |
| --- | --- | --- | --- |
| `favicon` | SVG + 1024×1024 PNG | the station mark folded into a square ("ou" over "zx"), chalk strokes thickened for 16 px on a rounded tile of the wall's teal (visible on light and dark tab bars) | browser tab (`favicon.svg`, `favicon.ico`) |
| `app-icon` | 1024×1024 | the same folded mark, full bleed on the teal (inside the maskable safe zone) | Apple touch icon, installable app icons |
| `og-default` | 1200×630 | the television on the papered wall, its screen showing the station ident (the mark and ".me" in phosphor); beside it the owner's name and "Software engineer" | link preview of every page without its own |
| `og-blog` | 1200×630 | the same set; beside it the owner's name, "Blog" and "What I learn and try" | link preview of the blog |
| `og-portfolio` | 1200×630 | the same set; beside it the owner's name, "Portfolio" and "Selected projects" | link preview of the portfolio |
| `og-jcard`, `og-jcard-<kind>` | 1200×630 PNG | the cassette's J-card on the study's oxblood paper, its band in the kind's stripe with the maker's mark and C-60, three ruled lines and the rule over the facts left empty; the cassette in the kind's shell beside it (no kind: white with the red stripe) | base of a post's drawn link preview; the API writes the title, the kind, the length and the year |
| `og-sleeve-1` … `og-sleeve-4` | 1200×630 PNG | the VHS sleeve in one of the shelf's colourways on the den's avocado paper, the maker's line across its top and an empty paper band | base of a project's drawn link preview; the API prints the logo, the title and the facts |
| `email-header` | 1200×300 | the masthead: the station mark and ".me" on the deep wall, the owner's name | transactional email banner |
| `portrait` | 512×512 | a photo of the owner (hand-made, not drawn) | JSON-LD `Person.image` |

## A product with its own skin

A product with its own skin edits `scripts/brand.ts`, or drops its own originals with these ids into `design/incoming/` and runs `media`.
